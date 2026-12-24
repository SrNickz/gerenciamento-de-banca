/* Controle de Banca · extras.js
   Extras: risco, diário, ajuda, níveis, notas, ajuste de banca, metas do período, editor de layout, menu, Personalizar, números animados e inicialização.
   Os arquivos são carregados em ordem pelo index.html e compartilham o escopo global. */
function rRisk(){
 const a=ACT(V()),s=ST(a),b=Math.max(0,bankOf(G()));
 let running=0,peak=0,maxDD=0,negStreak=0,mostNeg=0;
 a.forEach(r=>{running+=r.pl;peak=Math.max(peak,running);maxDD=Math.max(maxDD,peak-running);negStreak=r.pl<0?negStreak+1:0;mostNeg=Math.max(mostNeg,negStreak)});
 $('#riskCards').innerHTML=card('Banca atual',money(b),cls(b))+card('Drawdown histórico em resultados',money(maxDD),'neg','maior recuo a partir de um pico do P&L')+card('Maior sequência de perdas',mostNeg,'neg','operações consecutivas')+card('Stop Loss atingidos',s.sl,'neg',a.length?pct(s.sl/a.length*100)+' das operações':'sem operações')+card('Retorno médio por operação',pct(s.ret),cls(s.ret))+card('Pior resultado',money(s.worst),'neg');
 const by=S.games.filter(g=>S.set.gm==='all'||S.set.gm===g.id).map(g=>({g,rows:a.filter(r=>r.g.id===g.id)}));
 const exposure=sum(by.map(x=>sum(x.rows.map(r=>Math.abs(r.pl)))))||1;
 $('#riskGame').innerHTML=by.map(x=>{const vol=sum(x.rows.map(r=>Math.abs(r.pl))),pl=sum(x.rows.map(r=>r.pl)),share=vol/exposure*100;
 return `<div class="risk-game"><div><b>${esc(x.g.name)}</b><span class="${cls(pl)}">${money(pl)} · ${nf(share,1)}%</span></div><div class="pg"><i style="width:${share}%;background:${pl>=0?'var(--ok)':'var(--loss)'}"></i></div><small class="mut">${x.rows.length} operação(ões) · peso calculado pelo movimento absoluto de resultados</small></div>`}).join('')||'<p class="mut">Sem dados de jogos neste filtro.</p>';
 const p=Math.max(.5,Math.min(25,+S.risk.pct||3)),n=Math.max(1,Math.min(20,+S.risk.n||5)),rest=b*Math.pow(1-p/100,n),loss=b-rest,restore=rest>0?(b/rest-1)*100:0;
 $('#riskPctV').textContent=nf(p,1)+'%';$('#riskNV').textContent=n+' sessões';
 $('#riskScenario').innerHTML='<div class="cards">'+card('Banca após sequência',money(rest),'neg')+card('Valor perdido',money(loss),'neg')+card('Recuperação necessária',pct(restore),'pos')+'</div><div class="pg risk-prog"><i style="width:'+(b?rest/b*100:0)+'%;background:var(--ok)"></i></div><p class="mut">Cenário matemático ilustrativo com percentuais aplicados à banca restante, não uma estimativa de chance.</p>';
 const lostLimit=a.filter(r=>r.st==='loss').length,missing=V().filter(r=>!r.closed).length;
 $('#riskAlerts').innerHTML=[
 {h:'Limite de perdas',t:lostLimit?`${lostLimit} registro(s) chegaram ao Stop Loss. Analise a frequência e considere encerrar a sessão ao atingir o limite.`:'Nenhum Stop Loss registrado no filtro atual. Isso não elimina o risco de perdas.'},
 {h:'Dados pendentes',t:missing?`${missing} operação(ões) ainda sem banca final. O diagnóstico melhora quando os resultados são preenchidos.`:'Todas as operações cadastradas possuem resultado final.'},
 {h:'Concentração',t:by.length&&Math.max(...by.map(x=>sum(x.rows.map(r=>Math.abs(r.pl)))/exposure))>.7?'Mais de 70% do volume absoluto de resultados está concentrado em um jogo.':'A distribuição está calculada a partir dos resultados disponíveis.'}
 ].map(x=>`<div class="box"><h3>${x.h}</h3><p class="mut">${x.t}</p></div>`).join('');
}
let DIARY_LIMIT=40,DIARY_FILTER='';
function rDiary(...a){return flipRun(()=>_rDiary(...a))}
function _rDiary(){
 const di=S.diary||[],games=[{id:'all',name:'Todos os jogos'},...S.games];
 const gameSel=$('#diGame'),filter=$('#diFilter');if(!gameSel||!filter)return;
 const prevGame=gameSel.value||S.games[0]?.id||'all',prevFilter=filter.value||'all';
 gameSel.innerHTML=S.games.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('');if(S.games.some(g=>g.id===prevGame))gameSel.value=prevGame;
 filter.innerHTML=games.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('');filter.value=games.some(g=>g.id===prevFilter)?prevFilter:'all';
 const nr=di.filter(x=>x.rule==='sim').length,good=di.filter(x=>x.mood==='calmo'||x.mood==='atento').length;
 $('#diaryCards').innerHTML=card('Sessões registradas',di.length)+card('Limites respeitados',di.length?pct(nr/di.length*100):'—','pos',nr+' de '+di.length)+card('Sessões calmas/atentas',di.length?pct(good/di.length*100):'—','','avaliação autorrelatada');
 const names=Object.fromEntries(S.games.map(g=>[g.id,g.name]));
 const moodLabels={calmo:'😌 Calmo',atento:'🎯 Atento',ansioso:'😟 Ansioso',impulsivo:'⚡ Impulsivo',cansado:'😴 Cansado'},ruleLabels={sim:'✅ Sim',parcial:'➖ Parcialmente',nao:'⛔ Não'};
 const current=di.filter(x=>filter.value==='all'||x.g===filter.value).sort((x,y)=>y.d.localeCompare(x.d));
 // v29: histórico longo — mostra os 40 mais recentes e carrega mais sob demanda (antes eram centenas de
 // formulários desenhados de uma vez: trocar para a aba Diário levava ~1 s com 2 anos de registros).
 if(DIARY_FILTER!==filter.value){DIARY_FILTER=filter.value;DIARY_LIMIT=40}
 const shown=current.slice(0,DIARY_LIMIT),more=current.length-shown.length;
 // v40: o histórico agora é agrupado por ano › mês (features.js → DIV.render)
 if(typeof DIV!=='undefined')DIV.render();
}



/* =================== CONTROLE DE BANCA v3: UX, metas, layouts =================== */
const PAGE_HELP={
 ops:'Cadastre operações, ajuste a banca com o lápis sem gerar lucro/prejuízo e confirme a banca final apenas com Enter. Os botões expandir e recolher avançam um nível da hierarquia por clique.',
 geral:'Visão consolidada do saldo, resultados e gráficos. O filtro de jogos e o período acima alteram a análise. Use Editar página para reorganizar os blocos.',
 stats:'Indicadores calculados somente a partir das operações registradas. Um ajuste manual da banca não é tratado como resultado de aposta.',
 goals:'Você pode definir metas para semanas e meses específicos, acompanhar metas antigas e consultar cada período também no calendário. Os objetivos são apenas referência para acompanhamento.',
 ins:'Analisa os resultados registrados e mostra padrões por horário, dia da semana e duração. As tendências observadas não garantem resultados futuros.',
 cal:'Cada célula representa um dia. Clique em dias com operações para abri-las. As metas mensais e semanais cadastradas aparecem acima do calendário.',
 calc:'Crie quadros e simulações, altere as opções pela engrenagem e compare cenários. Simulações não representam probabilidades reais de ganho.',
 flow:'Depósitos em vermelho e saques em verde, separados do lucro ou prejuízo das operações. O extrato mostra o saldo cumulativo conforme os lançamentos.',
 risk:'Mostra concentração, histórico de perdas e cenários hipotéticos para avaliar exposição. Não prevê a chance de sucesso.',
 diary:'Registre sentimentos, respeito aos limites e notas das sessões. Filtre por jogo para rever seu histórico.',
 cfg:'Temas, menu (com categorias), layout avançado, animações, efeitos com formato/cor/bloom das partículas, gráficos 3D, sincronização e dados. Use o Backup antes de redefinir os registros.'
};
const SECTION_HELP={
 'Metas do período':'Crie metas semanais ou mensais com data, jogo e indicador; o histórico permanece salvo.',
 'Disciplina':'Percentuais e sequências calculados dos resultados já confirmados.',
 'Fluxo de caixa':'Acompanhe depósitos e saques independentemente das operações e escolha como colorir cada tipo.',
 'Lançamentos':'Edite depósitos e saques aqui. Valores zero não alteram o saldo, mas constam no extrato.',
 'Visual':'Escolha cores, tamanho de texto, estilo e disposição da interface.',
 'Animações':'Configure cada efeito individualmente. Diminuir força e quantidade de partículas melhora a fluidez.',
 'Operações':'Controle a ordem, o comportamento padrão e a hierarquia de expansão.',
 'Gráficos':'Os gráficos refletem os registros e filtros atualmente selecionados.',
 'Dados':'Use backup para evitar perder registros armazenados neste navegador.',
 'Histórico e revisão':'As anotações são editáveis e ficam neste navegador até serem removidas.'
};
function infoUpdate(scope){
 document.documentElement.dataset.info=S.set.infoOn===0?'0':'1';
 if(S.set.infoOn===0){hideInfo();return}
 const headers=scope?.matches?.('main > section')
  ? scope.querySelectorAll('.ph,.cat,.box>h3')
  : document.querySelectorAll('main>section .ph,main>section .cat,main>section .box>h3');
 headers.forEach(h=>{
  if(h.querySelector('.info-button'))return;
  const sec=h.closest('main>section'),tab=sec?.id.slice(2)||'ops';
  const label=(h.querySelector('h2')?.textContent||h.textContent||'').trim();
  const msg=h.classList.contains('ph')?PAGE_HELP[tab]:SECTION_HELP[label]||`Nesta área de ${label.toLowerCase()}, os valores e quadros usam os dados cadastrados e os filtros da página. ${PAGE_HELP[tab]||''}`;
  const b=document.createElement('button');b.type='button';b.className='info-button';b.dataset.infoMessage=msg;b.dataset.infoTitle=label;b.title='Entenda esta seção';b.textContent='i';b.setAttribute('aria-label','Informações sobre '+label);h.append(b);
 });
}
let activeInfoTrigger=null,INFO_FADE=null,INFO_SEQ=0;
function hideInfo(){
 const p=$('#infoPopover'),seq=++INFO_SEQ;
 INFO_FADE?.cancel();INFO_FADE=null;
 if(p&&!p.hidden){
  if(S?.set?.anim==='off'||window.matchMedia('(prefers-reduced-motion: reduce)').matches||!p.animate)p.hidden=true;
  else try{
    const a=INFO_FADE=p.animate([{opacity:1,transform:'translateY(0) scale(1)',filter:'blur(0px)'},{opacity:0,transform:'translateY(-5px) scale(.97)',filter:'blur(3px)'}],
      {duration:170,easing:MOT.in,fill:'forwards'});
    a.finished.then(()=>{if(INFO_SEQ===seq){p.hidden=true;INFO_FADE=null}},()=>{});
  }catch(_){p.hidden=true}
 }
 if(activeInfoTrigger?.isConnected)activeInfoTrigger.setAttribute('aria-expanded','false');
 activeInfoTrigger=null;
}
function showInfo(b){
 const p=$('#infoPopover');
 // Se clicar novamente no mesmo ícone, feche em vez de abrir de novo.
 if(!p.hidden&&activeInfoTrigger===b){hideInfo();return}
 ++INFO_SEQ;INFO_FADE?.cancel();INFO_FADE=null;
 if(activeInfoTrigger?.isConnected)activeInfoTrigger.setAttribute('aria-expanded','false');
 activeInfoTrigger=b;b.setAttribute('aria-expanded','true');
 const r=b.getBoundingClientRect();
 p.innerHTML=`<strong>${esc(b.dataset.infoTitle||'Informações')}</strong>${esc(b.dataset.infoMessage||'')}`;
 p.hidden=false;
 const w=Math.min(340,innerWidth-24);
 p.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left))+'px';
 p.style.top=Math.max(12,Math.min(innerHeight-175,r.bottom+8))+'px';
 p.style.width=w+'px';
}

let TREE_TIMERS=[];
function applyTreeDepth(){
 const html=document.documentElement;
 // Termina de vez o que ainda estava agendado por um clique anterior.
 TREE_TIMERS.forEach(t=>{clearTimeout(t.id);if(!t.done)t.instant()});TREE_TIMERS=[];
 // v28: grupos dentro de grupos recolhidos não estão no DOM; o nível deles é definido direto nos dados
 // e eles já nascem no estado certo quando o pai for aberto.
 {const drawn=opsGroupKeys(),drawnOps=new Set($$('#ops .op').map(e=>e.dataset.id)),level={y:1,m:2,d:3};
  for(const key of opsDataGroupKeys()){if(!drawn.has(key))level[key[0]]>progressDepth?COL.add(key):COL.delete(key)}
  for(const r of opsTreeRows()){if(!drawnOps.has(r.o.id))progressDepth>=4?OPEN.add(r.o.id):OPEN.delete(r.o.id)}}
 const groups=$$('#ops .mg'),ops=$$('#ops .op');
 const label=()=>{$('#ex').textContent='▾ Expandir '+Math.min(4,progressDepth+1)+'/4';$('#co').textContent='▴ Recolher '+Math.max(0,progressDepth-1)+'/4';$('#ex').title='Abre mais um nível: ano › mês › dia › operação';$('#co').title='Fecha um nível'};
 const lv=el=>+el.className.match(/lv(\d)/)?.[1]||1;
 const gKey=el=>el.querySelector(':scope>.mh')?.dataset.mo;
 const instantAll=()=>{
  html.dataset.treeBulk='1';requestAnimationFrame(()=>requestAnimationFrame(()=>{html.dataset.treeBulk='0'}));
  groups.forEach(el=>{const key=gKey(el);if(!key)return;const col=lv(el)>progressDepth;el.classList.toggle('col',col);col?COL.add(key):COL.delete(key)});
  ops.forEach(el=>{const open=progressDepth>=4;if(open)ensureOpBody(el);el.classList.toggle('open',open);open?OPEN.add(el.dataset.id):OPEN.delete(el.dataset.id)});
  // Cria o conteúdo dos grupos que abriram e descarta o dos que fecharam (sem animar cabeçalhos).
  buildCore();
  label();
 };
 if(!motionAllowed()){instantAll();return}
 // Plano: só o que realmente muda de estado.
 let gPlan=groups.map(el=>({el,key:gKey(el),col:lv(el)>progressDepth,d:lv(el)})).filter(x=>x.key&&COL.has(x.key)!==x.col);
 let oPlan=ops.map(el=>({el,id:el.dataset.id,open:progressDepth>=4})).filter(x=>OPEN.has(x.id)!==x.open);
 /* v29: antes, com mais de 90 itens na árvore tudo mudava de uma vez, sem animação — com histórico grande
    "Expandir/Recolher" nunca animava. Agora só o que está na tela (ou perto dela) anima; o resto muda
    direto, num único render, e já aparece no estado certo quando a página rolar até ele. */
 let farBatch=null;
 {const vh=innerHeight,near=el=>{if(el.checkVisibility&&!el.checkVisibility({contentVisibilityAuto:true}))return false;/* conteúdo congelado fora da tela: medir forçaria desenhar tudo */const r=el.getBoundingClientRect();return r.height>0&&r.bottom>-160&&r.top<vh+160};
  const far=x=>!near(x.el);
  const gFar=new Set(gPlan.filter(far)),oFar=new Set(oPlan.filter(far));
  if(gFar.size||oFar.size){
   // O que está fora da tela é aplicado num único render DEPOIS das animações visíveis (com muito histórico
   // esse render pesa; feito antes, ele atrasava e engasgava a animação que o usuário está vendo).
   farBatch=()=>{
    gFar.forEach(x=>{x.col?COL.add(x.key):COL.delete(x.key)});
    oFar.forEach(x=>{x.open?OPEN.add(x.id):OPEN.delete(x.id)});
    html.dataset.treeBulk='1';requestAnimationFrame(()=>requestAnimationFrame(()=>{html.dataset.treeBulk='0'}));
    buildCore();
   };
   gPlan=gPlan.filter(x=>!gFar.has(x));oPlan=oPlan.filter(x=>!oFar.has(x));
  }}
 const collapsingGroups=new Set(gPlan.filter(x=>x.col).map(x=>x.el));
 const insideCollapsing=el=>{let p=el.parentElement?.closest('.mg');while(p){if(collapsingGroups.has(p))return true;p=p.parentElement?.closest('.mg')}return false};
 const expanding=progressDepth>(+html.dataset.prevDepth||0);html.dataset.prevDepth=String(progressDepth);
 let n=0;
 const sched=(delay,anim,instant)=>{const t={done:false,instant:()=>{t.done=true;instant()}};t.id=setTimeout(()=>{t.done=true;anim()},delay);TREE_TIMERS.push(t)};
 gPlan.forEach(x=>{
  const apply=()=>{x.col?COL.add(x.key):COL.delete(x.key)};
  const inst=()=>{apply();if(!x.col)ensureGroupContent(x.el);x.el.classList.toggle('col',x.col);const w=x.el.querySelector(':scope>.mc2');w&&w.style.removeProperty('height');if(x.col)dropGroupContent(x.el)};
  if(x.col&&insideCollapsing(x.el)){inst();return}            // dentro de um grupo que também recolhe
  const delay=(expanding?(x.d-1)*70:(4-x.d)*40)+Math.min(n++,8)*24;
  sched(delay,()=>{apply();revealHeight(x.el,!x.col)},inst);
 });
 oPlan.forEach(x=>{
  const inst=()=>{x.open?OPEN.add(x.id):OPEN.delete(x.id);if(x.open)ensureOpBody(x.el);x.el.classList.toggle('open',x.open);const b=x.el.querySelector(':scope>.body');b&&b.getAnimations().forEach(a=>a.cancel())};
  if(!x.open&&insideCollapsing(x.el)){inst();return}
  const delay=(expanding?250:0)+Math.min(n++,12)*22;
  sched(delay,()=>toggleOperation(x.el),inst);
 });
 // Último passo: o render do que está fora da tela, quando as animações visíveis já terminaram.
 if(farBatch){const end=(expanding?250:0)+Math.min(n,12)*24+groupMotionDuration()+60;sched(gPlan.length||oPlan.length?Math.max(end,300):0,farBatch,farBatch)}
 label();
}

let noteTarget='';
function openNote(el){noteTarget=el.closest('.op').dataset.id;const o=S.ops.find(x=>x.id===noteTarget);$('#noteFull').value=o?.n||'';$('#noteDialog').returnValue='';$('#noteDialog').showModal();$('#noteFull').focus()}
function confirmBank(el,t){const o=S.ops.find(x=>x.id===el.dataset.id),r=R.find(x=>x.o.id===o.id);if(!o||!r)return;
 const raw=t.value.trim(),value=raw===''?r.auto:Number(raw);
 if(!Number.isFinite(value)||value<0){toast('Digite um saldo válido.');t.focus();return}
 if(o.f!==''){
  // Freeze the registered P/L and stop classifications of this and later completed sessions.
  // A cash adjustment should never retroactively become a win or a loss.
  const sameGame=R.filter(row=>row.g.id===r.g.id),i=sameGame.findIndex(row=>row.o.id===o.id);
  sameGame.slice(Math.max(0,i)).forEach(row=>{if(row.closed){if(row.o.pnlBasis===undefined)row.o.pnlBasis=row.bank;if(!row.o.statusLock)row.o.statusLock=row.st}});
  o.balanceAfterFinal=true
 }
 delete o.summaryCarry; o.manualBank=value;t.readOnly=true;t.type='text';t.value=money(value);bankEditUi(el,false);el.querySelector('.bank-hint').textContent='Saldo ajustado manualmente';
 t.blur();upd();toast('Saldo ajustado; os resultados históricos foram preservados.');
}
/* v53bu — lápis vira ✓ (confirmar) e aparece um ✕ ao lado para cancelar; Esc também cancela */
function bankEditUi(el,on){
 const b=el.querySelector('.bank-pencil:not(.bank-cancel):not(.pen53)'),wrap=b?.parentElement;if(!b)return;
 /* o decorador de ícones guarda o ícone antigo em data-ic53; sem limpar, ficava lápis + ✓ juntos */
 delete b.dataset.ic53;delete b.dataset.emo53;b.textContent=on?'✓':'✎';b.classList.toggle('editing',on);
 b.title=on?'Confirmar o ajuste e bloquear':'Habilitar ajuste manual da banca sem mexer no resultado';
 let c=wrap.querySelector('.bank-cancel');
 if(on&&!c)b.insertAdjacentHTML('afterend','<button type="button" class="bank-pencil bank-cancel" data-bank-cancel title="Cancelar edição" aria-label="Cancelar edição">✕</button>');
 else if(!on&&c)c.remove();
}
function bankToggle(b){const el=b.closest('.op'),t=el.querySelector('[data-f=b]');
 if(t.readOnly){const r=R.find(x=>x.o.id===el.dataset.id);t.type='number';t.step='any';t.value=String(r?.bank??0);t.readOnly=false;bankEditUi(el,true);t.focus();t.select()}
 else confirmBank(el,t);
}
function bankCancel(el){
 const t=el?.querySelector('[data-f=b]');if(!t||t.readOnly)return;
 const r=R.find(x=>x.o.id===el.dataset.id);
 t.readOnly=true;t.type='text';t.value=money(r?.bank??0);bankEditUi(el,false);t.blur();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target?.matches?.('.op [data-f=b]')&&!e.target.readOnly){e.preventDefault();bankCancel(e.target.closest('.op'))}});

// O lápis do resumo modifica o saldo de referência, nunca o resultado de uma operação.
function beginSummaryBankEdit(){
 const editor=$('#summaryBankEditor'),button=$('[data-summary-bank-edit]'),amount=$('#summaryBankAmount'),input=$('#summaryBankInput');
 if(!editor||!button||!amount||!input)return;
 editor.hidden=false;amount.hidden=true;button.hidden=true;input.value=bankOf(G()).toFixed(2);input.focus();input.select();
}
function cancelSummaryBankEdit(){
 const editor=$('#summaryBankEditor'),button=$('[data-summary-bank-edit]'),amount=$('#summaryBankAmount');
 if(editor)editor.hidden=true;if(button)button.hidden=false;if(amount)amount.hidden=false;
}
function saveSummaryBankEdit(){
 const input=$('#summaryBankInput');if(!input)return;
 const raw=input.value.trim(),nextValue=Number(raw);
 if(raw===''||!Number.isFinite(nextValue)||nextValue<0){toast('Digite um saldo válido e não negativo.');input.focus();return}
 const games=G(),current=bankOf(games),delta=nextValue-current;
 if(Math.abs(delta)<.005){cancelSummaryBankEdit();return}
 // Em "Todos os jogos", ajustar o total equivale a aplicar a diferença ao
 // último jogo com operações, preservando os saldos dos demais jogos.
 const last=V().at(-1),game=last?.g||games.at(-1);
 if(!game){toast('Crie um jogo para registrar a banca.');return}
 const gameTarget=bankOf([game])+delta;
 if(gameTarget<-.005){toast('O ajuste tornaria negativo o saldo de '+game.name+'. Selecione o jogo individualmente para ajustar.');input.focus();return}
 if(last&&last.g.id===game.id){
  const alvoOp=gameTarget-(last.bn||0); // o bônus já lançado continua somado por fora
  if(last.closed){last.o.summaryCarry=+alvoOp.toFixed(2);}
  else{last.o.manualBank=Math.max(0,+alvoOp.toFixed(2));delete last.o.summaryCarry;}
 }else{
  // Sem operações, não existe lucro ou prejuízo a preservar.
  game.init=+(gameTarget-(BN0.get(game.id)||0)).toFixed(2);
 }
 upd();
 const displayed=$(`.op[data-id="${last?.o.id||''}"] [data-f="b"]`);
 if(displayed&&!last.closed&&displayed.readOnly)displayed.value=money(last.o.manualBank);
 toast('Banca atual ajustada. O histórico de lucro e prejuízo não foi alterado.');
}

function periodRange(g){
 const s=g.type==='month'?g.period.slice(0,7)+'-01':g.period;const e=g.type==='month'?new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7),0)).toISOString().slice(0,10):ymd(new Date(new Date(s+'T12:00').getTime()+6*864e5));return {from:s,to:e};
}
function periodValue(g){const {from,to}=periodRange(g),rows=ACT(R.filter(r=>r.o.d>=from&&r.o.d<=to&&(g.game==='all'||r.g.id===g.game)));
 if(g.kind==='days'){const days=dayMap(rows);return Object.values(days).filter(v=>v>0).length}return sum(rows.map(r=>r.pl));}
function periodCard(g,small=false){const {from,to}=periodRange(g),value=periodValue(g),total=+g.target||0,p=total>0?Math.max(0,Math.min(100,value/total*100)):0;
 const finished=to<today(),future=from>today(),state=finished?(value>=total?'Atingida':'Encerrada'):future?'Planejada':'Em andamento';
 const game=g.game==='all'?'Todos os jogos':S.games.find(x=>x.id===g.game)?.name||'Jogo removido';
 return `<div class="goal-entry" data-pgoal="${esc(g.id)}"><div class="goal-top"><b>${g.type==='month'?'📅 Mês':'🗓️ Semana'} · ${fd(from)}${g.type==='week'?' – '+fd(to):''}</b>${small?'':`<span class="goal-actions"><button data-pg-edit="${esc(g.id)}" title="Editar meta">✎</button><button data-pg-del="${esc(g.id)}" title="Excluir meta">✕</button></span>`}</div>
 <div class="goal-meta">${g.kind==='profit'?'Meta de lucro':'Dias positivos'} · ${esc(game)} · ${state}</div><strong class="${cls(value)}">${g.kind==='profit'?money(value):value} / ${g.kind==='profit'?money(total):total}</strong>
 <div class="pg"><i style="width:${p}%"></i></div><div class="goal-percent">${nf(p,0)}% concluído</div></div>`;
}
function renderPeriodGoals(...a){return flipRun(()=>_renderPeriodGoals(...a))}
function _renderPeriodGoals(){const h=$('#pgHistory');if(!h)return;const sel=$('#pgGame'),val=sel.value||'all';sel.innerHTML='<option value="all">Todos os jogos</option>'+S.games.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('');sel.value=val;
 const filter=$('#pgFilter').value||'all',goals=[...(S.periodGoals||[])].sort((a,b)=>b.period.localeCompare(a.period));
 const seen=goals.filter(g=>{const r=periodRange(g);return filter==='all'||(filter==='current'&&r.from<=today()&&r.to>=today())||(filter==='past'&&r.to<today())||(filter==='future'&&r.from>today())});
 $('#pgCount').textContent=seen.length+' meta(s)';h.innerHTML=seen.map(g=>periodCard(g)).join('')||'<div class="box mut">Nenhuma meta registrada para este filtro.</div>';
}
function renderCalGoals(){const el=$('#calGoals');if(!el)return;const monthGoals=(S.periodGoals||[]).filter(g=>g.type==='month'&&g.period===CM);const begin=CM+'-01',days=new Date(Date.UTC(+CM.slice(0,4),+CM.slice(5,7),0)).getUTCDate(),end=CM+'-'+String(days).padStart(2,'0');
 const weeks=(S.periodGoals||[]).filter(g=>g.type==='week'&&periodRange(g).from<=end&&periodRange(g).to>=begin);const visible=g=>S.set.gm==='all'||g.game==='all'||g.game===S.set.gm;el.innerHTML=[...monthGoals,...weeks].filter(visible).map(g=>periodCard(g,true)).join('')||'<p class="mut">Sem metas cadastradas para este mês. Crie uma na aba Metas e disciplina para acompanhar aqui.</p>';
}
function saveGoal(){const date=$('#pgDate').value||today(),type=$('#pgType').value,period=type==='week'?gk(date,'w'):date.slice(0,7),target=Number($('#pgValue').value),kind=$('#pgKind').value,game=$('#pgGame').value;
 if(!Number.isFinite(target)||target<=0){toast('Defina uma meta maior que zero.');$('#pgValue').focus();return}
 const id=$('#pgSave').dataset.editId||uid(),item={id,type,period,target,kind,game},at=S.periodGoals.findIndex(g=>g.id===id);
 if(at>=0)S.periodGoals[at]=item;else S.periodGoals.push(item);
 $('#pgSave').textContent='＋ Salvar meta do período';delete $('#pgSave').dataset.editId;save();rGoals();rCal();if(at<0){const el=[...document.querySelectorAll('#pgHistory [data-pgoal]')].find(e=>e.dataset.pgoal===id);animateJustCreated(el)}toast('Meta salva e vinculada ao calendário.');
}

/* Layout: reorder inside the same parent to preserve functionality of each panel.
   Persistent IDs for static categories, grids and boxes; dynamic operation tiles share a template. */
let layoutEditing=false,layoutDragging=null,layoutDraftBefore=null,layoutScanBusy=false;const layoutDefaults={};
const layoutAvailable=el=>el.matches('section > .cat, section > .bar, section > .box, section > .grid, section > .cards, section > .wrap, section > .div, .grid > .box, .wgrid > [data-w], .tiles > .t');
function layoutKey(el){if(el.dataset.lk)return el.dataset.lk;
 const sec=el.closest('main>section');if(!sec)return '';
 if(el.closest('.tiles'))return el.dataset.lk='op-'+el.closest('.op').dataset.id+'-tile-'+[...el.parentElement.children].indexOf(el);
 if(el.dataset.w)return el.dataset.lk='widget-'+el.dataset.w;
 const p=el.parentElement,idx=[...p.children].filter(ch=>layoutAvailable(ch)).indexOf(el);
 // Stable parent key independent of its current position. Parent block is tagged before its children.
 const parentKey=p.id||p.dataset.lk||sec.id;
 return el.dataset.lk=parentKey+'::'+idx+':'+(el.id||el.tagName.toLowerCase());
}
function layoutScan(sec=$('#t-'+activeTab())){
 if(layoutScanBusy||!sec)return false;
 layoutScanBusy=true;let changed=false;
 const targets=sec.querySelectorAll(':scope > .cat,:scope > .bar,:scope > .box,:scope > .grid,:scope > .cards,:scope > .wrap, :scope > .grid > .box, :scope > .wgrid > [data-w], .tiles > .t');
 for(const el of targets){
  if(!layoutAvailable(el))continue;
  if(!el.dataset.lk){layoutKey(el);changed=true}
  const grip=el.querySelector(':scope > .layout-grip');
  if(layoutEditing&&!grip){const g=document.createElement('button');g.type='button';g.textContent='⠿';g.className='layout-grip';g.title='Arraste para reorganizar';g.draggable=true;el.append(g)}
  if(!layoutEditing&&grip)grip.remove();
 }
 layoutScanBusy=false;if(changed)sec._layoutDirty=true;return changed;
}
// A posição dos cards de uma operação deve ser reaproveitada em TODAS as operações.
// Identidade semântica evita vincular a personalização ao ID de uma operação antiga.
function layoutTileId(el){return el.dataset.kpi||el.querySelector(':scope > span')?.textContent?.trim()||''}
function layoutSnapshot(page){
 const sec=$('#t-'+page);if(!sec)return [];
 layoutScan(sec);
 const all=[...sec.querySelectorAll('[data-lk]')].filter(layoutAvailable);
 const staticItems=all.filter(el=>!el.closest('.op .tiles')).map(el=>({key:el.dataset.lk,group:el.parentElement.id||el.parentElement.className||'section',width:el.style.width,height:el.style.height}));
 if(page==='ops'){
   const first=sec.querySelector('.op .tiles');
   if(first)for(const el of first.children){const id=layoutTileId(el);if(id)staticItems.push({key:'tile-template:'+id,group:'operation-tiles',width:el.style.width,height:el.style.height})}
 }
 return staticItems;
}
function layoutApplyTileTemplate(saved,sec){
 if(!sec||!saved)return;
 let template=saved.filter(item=>typeof item.key==='string'&&item.key.startsWith('tile-template:'));
 // Migração dos layouts antigos que usavam IDs específicos de operação.
 if(!template.length){
   const old=saved.filter(item=>/^op-.+-tile-\d+$/.test(item.key||''));
   if(old.length){
     const first=sec.querySelector('.op .tiles');
     if(first){
       const originals=[...first.children].sort((a,b)=>{
         const idx=el=>Number((el.dataset.lk||'').match(/-tile-(\d+)$/)?.[1]??999);
         return idx(a)-idx(b)
       });
       const used=new Set();
       template=old.map(item=>{
         const match=item.key.match(/-tile-(\d+)$/),idx=match?Number(match[1]):-1;
         const id=layoutTileId(originals[idx]);if(!id||used.has(id))return null;
         used.add(id);return {...item,key:'tile-template:'+id};
       }).filter(Boolean);
     }
   }
 }
 if(!template.length)return;
 for(const parent of sec.querySelectorAll('.op .tiles')){
   const tiles=[...parent.children],byId=new Map(tiles.map(el=>[layoutTileId(el),el]));
   const selected=[];
   for(const item of template){const el=byId.get(item.key.slice('tile-template:'.length));if(!el||selected.includes(el))continue;
     el.style.width=item.width||'';el.style.height=item.height||'';selected.push(el);
   }
   const order=[...selected,...tiles.filter(el=>!selected.includes(el))];
   if(!order.every((el,i)=>el===tiles[i]))order.forEach(el=>parent.append(el));
 }
}
function layoutApply(saved,page=activeTab()){if(!saved)return;
 const sec=$('#t-'+page);if(!sec)return;layoutScan(sec);const all=[...sec.querySelectorAll('[data-lk]')].filter(layoutAvailable),map=new Map(all.map(el=>[el.dataset.lk,el]));
 for(const item of saved){const el=map.get(item.key);if(!el)continue;el.style.width=item.width||'';el.style.height=item.height||''}
 // reordering reuses live nodes, without innerHTML (no loss of input focus or event listeners).
 const groups=new Map();for(const item of saved){const el=map.get(item.key);if(!el)continue;const p=el.parentElement;if(!groups.has(p))groups.set(p,[]);groups.get(p).push(el)}
 for(const [p,nodes] of groups){
   const slots=[...p.children].filter(el=>el.hasAttribute('data-lk'));
   if(slots.length===nodes.length&&slots.every((el,i)=>el===nodes[i]))continue;
   const ordered=[...nodes,...slots.filter(el=>!nodes.includes(el))];
   // Replace the SAME slots; leave other DOM nodes precisely where they were.
   // Appending to the parent pushed the operational form below history in older builds.
   const markers=slots.map(el=>{const marker=document.createComment('layout-slot');p.replaceChild(marker,el);return marker});
   ordered.forEach((el,i)=>{if(markers[i])p.replaceChild(el,markers[i])});
 }
 if(page==='ops')layoutApplyTileTemplate(saved,sec);
}
function chooseLayout(){const select=$('#layoutPreset');if(!select)return;const current=S.layoutActive||'';
 select.innerHTML='<option value="">Padrão do site</option>'+S.layouts.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');select.value=S.layouts.some(x=>x.id===current)?current:'';
}
function layoutButtons(){const saveBtn=$('#layoutSave'),cancelBtn=$('#layoutCancel');$('#layoutToggle').textContent=layoutEditing?'✥ Organizando...':'✥ Editar página';saveBtn.hidden=cancelBtn.hidden=!layoutEditing;$('#layoutToggle').disabled=layoutEditing;
 document.documentElement.dataset.layoutEdit=layoutEditing?'1':'0';layoutScan($('#t-'+activeTab()));}
function layoutBegin(){layoutEditing=true;layoutDraftBefore=layoutSnapshot(activeTab());layoutButtons();toast('Arraste pelo ⠿ e redimensione pelo canto inferior direito.');}
function layoutEnd(restore){if(restore&&layoutDraftBefore)layoutApply(layoutDraftBefore);layoutEditing=false;layoutDraftBefore=null;layoutButtons()}
function layoutConfirm(){const name=$('#layoutName').value.trim().slice(0,48);if(!name){$('#layoutName').focus();return}
 let pages={};const active=S.layouts.find(x=>x.id===S.layoutActive);if(active)pages={...active.pages};
 pages[activeTab()]=layoutSnapshot(activeTab());const item={id:uid(),name,pages};S.layouts.push(item);S.layoutActive=item.id;chooseLayout();save();layoutEnd(false);$('#layoutDialog').close();toast('Nova configuração salva em Personalizar → Layout.');
}
function applyLayoutForTab(){
 const sec=$('#t-'+activeTab());if(!sec)return;
 const added=layoutScan(sec),key=S.layoutActive||'default',active=S.layouts.find(x=>x.id===S.layoutActive);
 const config=active?.pages?.[activeTab()]||layoutDefaults[activeTab()];
 if(config&&(added||sec._layoutDirty||sec._lastAppliedLayout!==key)){layoutApply(config);sec._lastAppliedLayout=key;sec._layoutDirty=false}
 // Não atualizar todos os componentes a cada clique de navegação.
}
let EXTRAS_TAB='';
function extrasUpdate(){
 if(!S)return;
 const tab=activeTab(),sec=$('#t-'+tab);
 if(!sec)return;
 infoUpdate(sec);
 layoutScan(sec);
 if(!layoutDefaults[tab])layoutDefaults[tab]=layoutSnapshot(tab);
 if(!layoutEditing)applyLayoutForTab();
 if(EXTRAS_TAB!==tab){
  EXTRAS_TAB=tab;
  if($('#sInfo'))$('#sInfo').value=S.set.infoOn===0?'0':'1';
  chooseLayout();
 }
}
function daySeries(){const rows=V(),by={},balances=new Map(G().map(g=>[g.id,+g.init]));rows.forEach(r=>{const d=r.o.d;(by[d]=by[d]||{pl:0,balance:0});if(r.closed)by[d].pl+=r.pl;balances.set(r.g.id,r.next);by[d].balance=sum([...balances.values()])});return Object.keys(by).sort().map(d=>({d,pl:by[d].pl,balance:by[d].balance}))}
function renderOpsDash(){const list=daySeries(),type=$('#opsDashType')?.value||'line',metric=$('#opsDashMetric')?.value||'net',canvas=$('#opsDashCanvas'),tbl=$('#opsDashTable'),wrap=$('#opsDashChartWrap');if(!canvas||!tbl||!wrap)return;const labels=list.map(x=>fd(x.d)),data=list.map(x=>metric==='balance'?x.balance:x.pl),label=metric==='balance'?'Banca ao final do dia':'Lucro/prejuízo do dia',col=metric==='balance'?'#7e57c2':'#2ecc71';if(type==='table'){wrap.hidden=true;tbl.hidden=false;tbl.innerHTML='<div class="wrap"><table><thead><tr><th>Data</th><th>'+label+'</th></tr></thead><tbody>'+list.map(x=>`<tr><td>${fd(x.d)}</td><td class="${cls(metric==='balance'?x.balance:x.pl)}">${money(metric==='balance'?x.balance:x.pl)}</td></tr>`).join('')+'</tbody></table></div>';return}wrap.hidden=false;tbl.hidden=true;const ch=Chart.getChart(canvas)||new Chart(canvas,{type:type==='bar'?'bar':'line',data:{labels,datasets:[{label,data,borderColor:col,backgroundColor:type==='area'?'rgba(126,87,194,.18)':col,tension:.22,fill:type==='area'}]},options:{plugins:{legend:{display:false}}}});ch.type=type==='bar'?'bar':'line';ch.data.labels=labels;ch.data.datasets=[{label,data,borderColor:col,backgroundColor:type==='area'?'rgba(126,87,194,.18)':col,tension:.22,fill:type==='area'}];ch.update()}
function openOpsDash(){const d=$('#opsDashDialog');if(!d||d.open)return;d.showModal();requestAnimationFrame(()=>{if(d.open)renderOpsDash()})}
function closeOpsDash(){const d=$('#opsDashDialog');if(!d||!d.open)return;const a=document.activeElement;if(a instanceof HTMLElement && d.contains(a))a.blur();d.close('cancel');document.querySelectorAll('.chart-tip').forEach(el=>el.remove())}

function initExtras(){
 $('#pgDate').value=today();$('#pgGame').innerHTML='<option value="all">Todos os jogos</option>';
 // Backup completo: operações, jogos, saques, depósitos, metas, diários,
 // layouts, temas e preferências. Continua compatível com o backup em texto.
 const backupName=()=>`Controle_de_Banca_backup_${new Date().toISOString().slice(0,10)}.json`;
 $('#backupDownload')?.addEventListener('click',()=>{
   flushSave();
   const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json;charset=utf-8'});
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=backupName();document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
   toast('Backup completo gerado. Guarde o arquivo em local seguro.');
 });
 $('#backupSelect')?.addEventListener('click',()=>$('#backupFile')?.click());
 $('#backupFile')?.addEventListener('change',async e=>{
   const file=e.target.files?.[0];e.target.value='';if(!file)return;
   try{
     if(file.size>4_000_000)throw new Error('O arquivo supera o limite de 4 MB.');
     const raw=await file.text(),p=JSON.parse(raw);
     if(!validBackupShape(p))throw new Error('Estrutura de backup inválida ou incompatível.');
     if(!confirm(`Importar ${p.ops.length} operações e ${p.games.length} jogos? Isso substituirá os dados deste dispositivo e poderá sincronizar as mudanças via Wi-Fi. Recomendamos baixar antes uma cópia dos dados atuais.`))return;
     // Nunca substituir dados se não foi possível proteger o estado anterior.
     try{localStorage.setItem('banca-backup-antes-importacao-'+Date.now(),JSON.stringify(S))}
     catch(_){throw new Error('Não foi possível guardar a cópia de recuperação. Baixe um backup e libere espaço antes de importar.')}
     S=norm(p);renameDefaultGame(S);all();save();flushSave();
     $('#msg').textContent='Backup completo importado com sucesso.';
     toast('Operações e personalizações restauradas.');
   }catch(error){$('#msg').textContent='Falha na importação: '+error.message}
 });
 $('#sInfo').value=S.set.infoOn===0?'0':'1';layoutButtons();
 const note=$('#noteDialog');note.addEventListener('close',()=>{if(note.returnValue==='save'){const o=S.ops.find(x=>x.id===noteTarget);if(o){o.n=$('#noteFull').value;const e=$(`.op[data-id="${o.id}"] .note`);if(e)e.value=o.n;save();toast('Anotação salva.')}}note.returnValue='';});
 const modal=$('#layoutDialog');modal.addEventListener('close',()=>{modal.returnValue='';});
 // Cancelar ignora a validação de nome obrigatório e nunca grava rascunhos.
 $('#layoutDialogCancel').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();modal.close('cancel')});
 $('#noteDialogCancel').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();note.close('cancel')});
 // Captura o clique antes de outros controles, inclusive quando um painel impede bubbling.
 document.addEventListener('click',e=>{
  if(!e.target.closest?.('.info-button,#infoPopover'))hideInfo();
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hideInfo()},true);
 document.addEventListener('click',e=>{const t=e.target;
  if(t.closest('.info-button')){e.stopPropagation();showInfo(t.closest('.info-button'));return}
  if(!t.closest('#infoPopover'))hideInfo();
  const b=t.closest('button');if(!b)return;
  if(b.matches('[data-summary-bank-edit]')){beginSummaryBankEdit();return}
  if(b.matches('[data-summary-bank-save]')){saveSummaryBankEdit();return}
  if(b.matches('[data-summary-bank-cancel]')){cancelSummaryBankEdit();return}
  if(b.matches('[data-bank-edit]')){bankToggle(b);return}
  if(b.matches('[data-bank-cancel]')){bankCancel(b.closest('.op'));return}
  if(b.id==='pgSave'){saveGoal();return}
  if(b.dataset.pgDel){const id=b.dataset.pgDel,el=b.closest('[data-pgoal]');animateRemoval(el,()=>{S.periodGoals=S.periodGoals.filter(g=>g.id!==id);save();renderPeriodGoals();renderCalGoals();toast('Meta removida')});return}
  if(b.dataset.pgEdit){const g=S.periodGoals.find(g=>g.id===b.dataset.pgEdit);if(!g)return;$('#pgType').value=g.type;$('#pgDate').type=g.type==='month'?'month':'date';$('#pgDate').value=g.period;$('#pgKind').value=g.kind;$('#pgValue').value=g.target;$('#pgGame').value=g.game;$('#pgSave').dataset.editId=g.id;$('#pgSave').textContent='✓ Atualizar meta';$('#pgDate').focus();return}
  if(b.id==='opsDashBtn'){openOpsDash();return}
  if(b.id==='opsDashClose'){e.preventDefault();e.stopPropagation();closeOpsDash();return}
  if(b.id==='layoutToggle'){layoutBegin();return}
  if(b.id==='layoutCancel'){layoutEnd(true);return}
  if(b.id==='layoutSave'){$('#layoutName').value='';$('#layoutDialog').returnValue='';$('#layoutDialog').showModal();$('#layoutName').focus();return}
  if(b.id==='layoutConfirm'){e.preventDefault();layoutConfirm();return}
  if(b.id==='layoutUse'){S.layoutActive=$('#layoutPreset').value;$('#t-'+activeTab())._lastAppliedLayout=null;save();applyLayoutForTab();toast('Layout selecionado');return}
  if(b.id==='layoutDelete'){const id=$('#layoutPreset').value;if(!id)return;S.layouts=S.layouts.filter(x=>x.id!==id);if(S.layoutActive===id)S.layoutActive='';chooseLayout();save();toast('Configuração de layout excluída.');return}
  if(b.id==='layoutReset'){S.layoutActive='';Object.entries(layoutDefaults).forEach(([k,v])=>layoutApply(v,k));chooseLayout();save();toast('Disposição original restaurada.');return}
 });
 document.addEventListener('click',e=>{const input=e.target.closest?.('.op input.note');if(input)openNote(input)},true);
 ['opsDashType','opsDashMetric'].forEach(id=>$('#'+id)?.addEventListener('change',renderOpsDash));
 const dash=$('#opsDashDialog');
 $('#opsDashClose')?.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();closeOpsDash()});
 dash?.addEventListener('click',e=>{if(e.target===dash)closeOpsDash()});
 dash?.addEventListener('close',()=>{document.querySelectorAll('.chart-tip').forEach(el=>el.remove())});
 document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.repeat||e.isComposing)return;
  const t=e.target;if(t.matches('#summaryBankInput')){e.preventDefault();saveSummaryBankEdit();return}
  if(t.matches('.op [data-f="b"]')){e.preventDefault();if(!t.readOnly)confirmBank(t.closest('.op'),t);return}
  if(t.matches('[placeholder^="auto:"]')&&t.value===''){const raw=t.placeholder.replace(/^auto:\s*/,'').replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.');const n=Number(raw);if(Number.isFinite(n)){t.value=n;t.dispatchEvent(new Event('input',{bubbles:true}));e.preventDefault();}}
 },true);
 document.addEventListener('change',e=>{if(e.target.id==='pgType'){const date=$('#pgDate');date.type=e.target.value==='month'?'month':'date';date.value=e.target.value==='month'?today().slice(0,7):today()}if(e.target.id==='sInfo'){S.set.infoOn=+e.target.value;infoUpdate();save()}if(e.target.id==='pgFilter')renderPeriodGoals();},true);
 document.addEventListener('dragstart',e=>{if(!layoutEditing)return;const grip=e.target.closest('.layout-grip');if(!grip)return;layoutDragging=grip.parentElement;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',layoutDragging.dataset.lk)},true);
 document.addEventListener('dragover',e=>{if(!layoutEditing||!layoutDragging)return;const target=e.target.closest('[data-lk]');if(target&&target!==layoutDragging&&target.parentElement===layoutDragging.parentElement){e.preventDefault();target.classList.add('drag-over')}},true);
 document.addEventListener('dragleave',e=>{e.target.closest?.('.drag-over')?.classList.remove('drag-over')},true);
 document.addEventListener('drop',e=>{const target=e.target.closest('[data-lk]');$$('.drag-over').forEach(x=>x.classList.remove('drag-over'));
 if(!layoutEditing||!layoutDragging||!target||target===layoutDragging||target.parentElement!==layoutDragging.parentElement)return;
 e.preventDefault();const p=target.parentElement;const moving=layoutDragging;const forward=!!(moving.compareDocumentPosition(target)&Node.DOCUMENT_POSITION_FOLLOWING);
 p.insertBefore(moving,forward?target.nextSibling:target);layoutDragging=null;},true);
 document.addEventListener('dragend',()=>{$$('.drag-over').forEach(x=>x.classList.remove('drag-over'));layoutDragging=null},true);
}

/* v3.5.4 — presets de navegação, localização e rolagem interna. */
const NAV_PLACEMENTS={rail:'side','rail-mini':'side',outline:'side',gradient:'side',
 'top-ribbon':'top','top-icons':'top','bottom-dock':'dock','bottom-icons':'dock','bottom-floating':'dock'};
function navReconcile(){
 const v=S.set;
 if(v.navAutoHide==null)v.navAutoHide=v.navBar==='floating'?1:0;
 if(v.navWidthSide==null)v.navWidthSide=216;
 if(v.navWidthIcons==null)v.navWidthIcons=76;
 if(v.navWidthHorizontal==null)v.navWidthHorizontal=650;
 if(v.navPrefsV===1)return;
 const legacy=v.sideSkin||'soft';
 const location=NAV_PLACEMENTS[legacy];if(location)v.lay=location;
 const bar={glass:'glass',outline:'outline',gradient:'gradient','top-ribbon':'solid','top-icons':'solid','bottom-floating':'floating','bottom-dock':'solid','bottom-icons':'solid',contrast:'dark'};
 const buttons={pill:'pill',boxed:'square',neon:'neon',outline:'outline',gradient:'gradient','top-ribbon':'underline','top-icons':'soft','bottom-floating':'soft','rail-mini':'soft'};
 v.navBar=bar[legacy]||'solid';v.navButtons=buttons[legacy]||'soft';
 v.navLabels=(['rail','rail-mini','top-icons','bottom-icons','bottom-floating'].includes(legacy))?'icons':'full';
 v.navSize=100;v.navPrefsV=1;v.sideSkin='soft';
 if(v.lay==='side'&&v.navLabels==='icons')v.sb=0;
}
// v36: com "Ícones e nomes" e o menu RECOLHIDO, o slider mexe na largura da coluna recolhida (a que está na tela);
// expandido, mexe na largura do menu aberto. Antes ele sempre mexia na largura do menu aberto e nada mudava na tela.
function navWidthMode(){const v=S.set;return ['top','dock'].includes(v.lay)?'horizontal':(v.navLabels==='icons'||(['side','right'].includes(v.lay)&&v.sb))?'icons':'side'}
function navWidthSync(){const s=document.getElementById('sNavWidth'),n=document.getElementById('sNavWidthValue');if(!s||!n)return;const mode=navWidthMode(),v=S.set;
 const conf=mode==='horizontal'?[280,1220,10,+v.navWidthHorizontal||650]:mode==='icons'?[Math.max(68,Math.round(44*(+v.navSize||100)/100)+22),240,2,+v.navWidthIcons||76]:[130,460,2,+v.navWidthSide||216];
 s.min=String(conf[0]);s.max=String(conf[1]);s.step=String(conf[2]);s.value=String(conf[3]);n.textContent=s.value+' px';}
function navSetWidthFromControl(){const el=document.getElementById('sNavWidth');if(!el)return;const val=+el.value,mode=navWidthMode();if(mode==='horizontal')S.set.navWidthHorizontal=val;else if(mode==='icons')S.set.navWidthIcons=val;else S.set.navWidthSide=val;
 document.getElementById('sNavWidthValue').textContent=val+' px';}
let navHideTimer=0;
function navCanAutoHide(){return Number(S?.set?.navAutoHide??0)===1;}
function navSetHidden(hidden){
 const root=document.documentElement,side=document.getElementById('side');
 root.dataset.navHidden=hidden?'1':'0';
 const toggle=document.getElementById('sbt'),reveal=document.getElementById('navReveal');
 toggle?.setAttribute('aria-expanded',String(!hidden));
 reveal?.setAttribute('aria-expanded',String(!hidden));
 side?.setAttribute('aria-hidden',String(hidden));
 if(hidden){side?.setAttribute('inert','');}
 else {side?.removeAttribute('inert');}
}
function navShow(){clearTimeout(navHideTimer);navSetHidden(false);}
function navHide(immediate=false){
 clearTimeout(navHideTimer);if(!navCanAutoHide())return;
 const hide=()=>{if(!navCanAutoHide())return;const side=document.getElementById('side');
  if(!immediate&&side?.matches(':hover'))return;
  navSetHidden(true);
 };
 if(immediate)hide();else navHideTimer=setTimeout(hide,190);
}
function navSyncAutoHide(){
 const side=document.getElementById('side');
 if(!navCanAutoHide()){clearTimeout(navHideTimer);navSetHidden(false);return;}
 if(side?.matches(':hover'))navShow();
 else navHide(true);
}
function navMeasureHeader(){
 const header=document.querySelector('header.top');
 if(header)document.documentElement.style.setProperty('--app-header-height',header.offsetHeight+'px');
}
function navApplyLook(){
 const r=document.documentElement,v=S.set;
 r.dataset.lay=v.lay||'side';r.dataset.sideSkin='soft';
 r.dataset.navBar=v.navBar||'solid';r.dataset.navFloat=String(v.navBar==='floating'||Number(v.navAutoHide??0)===1?1:0);r.dataset.navButtons=v.navButtons||'soft';r.dataset.navLabels=v.navLabels||'full';r.dataset.navAutoHide=String(v.navAutoHide??1);
 const n=Math.max(75,Math.min(150,Number(v.navSize)||100));
 r.style.setProperty('--nav-scale',String(n/100));
 r.style.setProperty('--nav-button',`clamp(34px,calc(44px * ${n/100}),68px)`);
 r.style.setProperty('--nav-gap',`clamp(3px,calc(6px * ${n/100}),10px)`);
 r.style.setProperty('--nav-rail-width',`calc(24px + clamp(34px,calc(44px * ${n/100}),68px))`);
 r.style.setProperty('--nav-expanded-width',`${Math.max(130,Math.min(460,+v.navWidthSide||216))}px`);
 r.style.setProperty('--nav-rail-width',`${Math.max(68,Math.round(44*n/100)+22,Math.min(240,+v.navWidthIcons||76))}px`);
 r.style.setProperty('--nav-horizontal-width',`${Math.max(280,Math.min(1220,+v.navWidthHorizontal||650))}px`);
 // The menu geometry is updated in CSS; do not rebuild the charts or data.
 const side=document.getElementById('side');if(side)side.classList.toggle('c',false);
 if(['side','right'].includes(v.lay)&&v.navLabels==='full'&&v.sb)side?.classList.add('c');
 navMeasureHeader();
 navSyncAutoHide();
}

let navButtonFrame=0;
function navScrollButtonState(){
 navButtonFrame=0;
 const nav=document.getElementById('tabs'),up=document.getElementById('navScrollUp'),down=document.getElementById('navScrollDown');
 if(!nav||!up||!down)return;
 const vertical=['side','right'].includes(document.documentElement.dataset.lay);
 const scrollable=vertical && nav.scrollHeight>nav.clientHeight+3;
 up.hidden=down.hidden=!scrollable;
 if(scrollable){up.disabled=nav.scrollTop<=2;down.disabled=nav.scrollTop>=nav.scrollHeight-nav.clientHeight-2;}
}
function navScheduleButtonState(){if(navButtonFrame)return;navButtonFrame=requestAnimationFrame(navScrollButtonState);}
function navUpdate(ensureVisible=false){
 const nav=document.getElementById('tabs');if(!nav)return;
 const tabs=[...nav.querySelectorAll('button[data-t]')],on=nav.querySelector('button.on');
 tabs.forEach(b=>{if(b===on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 navScheduleButtonState();
 if(ensureVisible&&on){requestAnimationFrame(()=>{
  const horizontal=!['side','right'].includes(document.documentElement.dataset.lay);
  const start=horizontal?on.offsetLeft:on.offsetTop,
        size=horizontal?on.offsetWidth:on.offsetHeight,
        view=horizontal?nav.clientWidth:nav.clientHeight,
        scroll=horizontal?nav.scrollLeft:nav.scrollTop;
  if(view<=0)return;
  const lead=scroll+Math.max(0,view*.12),tail=scroll+view-Math.max(0,view*.12);
  if(start<lead||start+size>tail){const target=Math.max(0,start+size/2-view/2);if(horizontal)nav.scrollTo({left:target,behavior:'smooth'});else nav.scrollTo({top:target,behavior:'smooth'});}
 });}
}
let pageScrollFrame=0;
function updatePageScroll(){pageScrollFrame=0;const root=document.scrollingElement||document.documentElement;
 const max=root.scrollHeight-root.clientHeight,p=max>0?Math.max(0,Math.min(1,root.scrollTop/max)):0;
 const el=document.getElementById('pageScrollFill');if(el)el.style.transform=`scaleX(${p})`;
}
function navInitialize(){
 const side=document.getElementById('side'), sensor=document.getElementById('navEdgeSensor'),reveal=document.getElementById('navReveal');
 if(typeof ResizeObserver!=='undefined'){const head=document.querySelector('header.top');if(head)new ResizeObserver(navMeasureHeader).observe(head);}
 for(const b of [sensor,reveal]){b?.addEventListener('pointerenter',navShow);b?.addEventListener('click',navShow);}
 side?.addEventListener('pointerenter',navShow);
 side?.addEventListener('pointerleave',()=>navHide());
 side?.addEventListener('focusin',()=>{if(navCanAutoHide())navShow()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navCanAutoHide())navHide(true)});
 const reset=document.getElementById('navStyleReset');
 reset?.addEventListener('click',()=>{
  Object.assign(S.set,{navBar:'solid',navButtons:'soft',navLabels:'full',navSize:100,navAutoHide:0,navWidthSide:216,navWidthIcons:76,navWidthHorizontal:650});
  $('#sNavBar').value='solid';$('#sNavButtons').value='soft';$('#sNavLabels').value='full';
  $('#sNavSize').value='100';$('#sNavSizeValue').textContent='100%';$('#sNavAutoHide').value='0';navWidthSync();
  navApplyLook();navUpdate(true);save();
 });
 const tabsEl=document.getElementById('tabs');
 tabsEl?.addEventListener('scroll',navScheduleButtonState,{passive:true});
 for(const [id,direction] of [['navScrollUp',-1],['navScrollDown',1]]){
  document.getElementById(id)?.addEventListener('click',()=>{
   if(!tabsEl)return;
   tabsEl.scrollBy({top:direction*Math.max(140,Math.min(260,tabsEl.clientHeight*.55)),behavior:'smooth'});
   navScheduleButtonState();
  });
 }
 window.addEventListener('scroll',()=>{if(!pageScrollFrame)pageScrollFrame=requestAnimationFrame(updatePageScroll);},{passive:true});
 window.addEventListener('resize',()=>{navMeasureHeader();updatePageScroll();navUpdate(false);},{passive:true});
 document.getElementById('tabs')?.addEventListener('keydown',e=>{
  const b=e.target.closest?.('button[data-t]');if(!b)return;
  const tabs=[...document.querySelectorAll('#tabs button[data-t]')].filter(x=>!x.classList.contains('nav-gone'));let i=tabs.indexOf(b);
  const horizontal=!['side','right'].includes(document.documentElement.dataset.lay);
  const backward=horizontal?'ArrowLeft':'ArrowUp',forward=horizontal?'ArrowRight':'ArrowDown';
  if(e.key===backward)i=(i-1+tabs.length)%tabs.length;
  else if(e.key===forward)i=(i+1)%tabs.length;
  else if(e.key==='Home')i=0;else if(e.key==='End')i=tabs.length-1;else return;
  e.preventDefault();tabs[i]?.focus();tabs[i]?.click();
 });
 navUpdate(false);updatePageScroll();
}
/* v3.5.11 — fases de flutuação embaralhadas, sem timers e sem
   varrer os cartões ao alternar de aba. O identificador de cada elemento
   é derivado da seção, grupo, posição e rótulo para permanecer estável. */
function floatHash32(value){
 let hash=2166136261;
 for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619)}
 return hash>>>0;
}
function floatSeedOne(el){
 if(el.dataset.floatSeeded==='1')return;
 const sec=el.closest('main > section')?.id||'site';
 const group=el.closest('[data-id],[data-w]');
 let index=0,prev=el;
 while((prev=prev.previousElementSibling))index++;
 const label=(el.querySelector(':scope > h3, :scope > span, :scope > .summary-bank-head')?.textContent||'').slice(0,48);
 const token=[sec,group?.getAttribute('data-id')||group?.getAttribute('data-w')||'',el.id,el.classList.contains('box')?'box':'card',index,label].join('|');
 const phase=floatHash32(token)/4294967296;
 const amplitude=.78+(floatHash32('a|'+token)/4294967296)*.44;
 el.style.setProperty('--float-phase',phase.toFixed(6));
 el.style.setProperty('--float-amplitude',amplitude.toFixed(4));
 el.dataset.floatSeeded='1';
}
function floatSeedTree(node){
 if(!node||node.nodeType!==1)return;
 if(node.matches?.('.card,.box'))floatSeedOne(node);
 node.querySelectorAll?.('.card,.box').forEach(floatSeedOne);
}
function initializeFloatingPhases(){
 const main=document.querySelector('main');if(!main)return;
 floatSeedTree(main);
 const obs=new MutationObserver(records=>{
  for(const record of records){for(const added of record.addedNodes){
   if(added.nodeType!==1)continue;
   if(added.matches?.('.card,.box')||added.querySelector?.('.card,.box'))floatSeedTree(added);
  }}
 });
 obs.observe(main,{subtree:true,childList:true});
}
/* =====================================================================================================
   v4 · PERSONALIZAR EM SUBABAS + DIÁLOGOS COM O MESMO MOVIMENTO
   ===================================================================================================== */
function initSettingsUI(){
 const nav=$('#cfgNav'),sec=$('#t-cfg');
 if(!nav||!sec)return;
 const panes=[...sec.querySelectorAll(':scope > .cfg-pane')],tabs=[...nav.querySelectorAll('[data-cfg]')];
 let cur='look';
 try{const v=sessionStorage.getItem('banca-cfg-pane');if(panes.some(p=>p.dataset.pane===v))cur=v}catch(_){}
 const show=(key,animate)=>{
  const next=panes.find(p=>p.dataset.pane===key);if(!next)return;
  cur=key;
  panes.forEach(p=>{p.hidden=p!==next});
  let active=null;
  tabs.forEach(b=>{const on=b.dataset.cfg===key;if(on)active=b;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1});
  try{sessionStorage.setItem('banca-cfg-pane',key)}catch(_){}
  if(animate)softEnter(next,{dy:0,blur:0,duration:200});   /* v53bs: sem desfoque na troca de seção (mais leve) */
  if(key==='motion')efList();
  if(active)nav.scrollLeft=Math.max(0,active.offsetLeft-(nav.clientWidth-active.offsetWidth)/2);
 };
 nav.addEventListener('click',e=>{const b=e.target.closest('[data-cfg]');if(b&&b.dataset.cfg!==cur)show(b.dataset.cfg,true)});
 nav.addEventListener('keydown',e=>{
  const i=tabs.findIndex(b=>b.dataset.cfg===cur);let n=-1;
  if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i-1+tabs.length)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;
  if(n<0)return;e.preventDefault();show(tabs[n].dataset.cfg,true);tabs[n].focus();
 });
 show(cur,false);
 // Filtro dos efeitos: esconde linhas e grupos sem correspondência.
 const q=$('#efSearch');
 q?.addEventListener('input',()=>{
  const t=q.value.trim().toLowerCase();
  $('#efl')?.querySelectorAll('.fx-group').forEach(g=>{
   let any=0;
   g.querySelectorAll('.efr').forEach(r=>{
    const hit=!t||r.textContent.toLowerCase().includes(t),panel=r.nextElementSibling;
    r.hidden=!hit;if(!hit&&panel?.classList.contains('efp')){panel.hidden=true;r.querySelector('[data-efx]')?.setAttribute('aria-expanded','false')}
    if(hit)any++;
   });
   g.hidden=!any;if(t&&any)g.open=true;
  });
 });
}
/* Diálogos: abrem com a entrada do CSS (fade + blur + mola) e FECHAM com o espelho dela.
   O fechamento nativo cortava seco. Programático (close()) e Esc passam pelo mesmo caminho. */
(function(){
 if(typeof HTMLDialogElement==='undefined')return;
 const proto=HTMLDialogElement.prototype,nativeClose=proto.close;
 proto.close=function(returnValue){
  const d=this;
  if(d._closing)return;
  if(!d.open||typeof S==='undefined'||!S||!motionAllowed()||!d.animate)return nativeClose.call(d,returnValue);
  d._closing=true;
  const time=Math.max(150,MOT.time(5,5)-70);
  const fin=()=>{d._closing=false;nativeClose.call(d,returnValue)};
  try{
   const a=d.animate([{opacity:1,transform:'translateY(0) scale(1)',filter:'blur(0px)'},{opacity:0,transform:'translateY(8px) scale(.97)',filter:'blur(4px)'}],{duration:time,easing:MOT.in,fill:'forwards'});
   try{d.animate([{opacity:1},{opacity:0}],{duration:time,easing:'ease-in',fill:'forwards',pseudoElement:'::backdrop'})}catch(_){}
   a.finished.then(()=>{fin();try{a.cancel()}catch(_){}},fin);
  }catch(_){fin()}
 };
 document.addEventListener('cancel',e=>{
  const d=e.target;
  if(d instanceof HTMLDialogElement&&d.open&&!d._closing&&typeof S!=='undefined'&&S&&motionAllowed()&&d.animate){e.preventDefault();d.close('cancel')}
 },true);
})();

/* ===== Números que mudam: contam do valor antigo ao novo (com leve destaque) =====
   Observa só texto de <b>/[data-k]/.mst dentro do <main>; funciona também quando o card é
   reconstruído (o valor anterior é lembrado por uma chave estável). Ligado por "Números contando". */
const NUMFX=(()=>{
 const SEL='b,[data-k],.mst,.num',LAST=new Map(),TOK=/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g,queue=new Set();
 let busy=false;
 const parse=t=>{
  if(!t||/[:/→]/.test(t)||t.length>40)return null;
  const m=t.match(TOK);if(!m||m.length!==1)return null;
  const tok=m[0],i=t.indexOf(tok),pre=t.slice(0,i),post=t.slice(i+tok.length);
  const dec=(tok.split(',')[1]||'').length,val=parseFloat(tok.replace(/\./g,'').replace(',','.'));
  if(!isFinite(val))return null;
  const neg=/[-−]/.test(pre),sign=/^\s*\+/.test(pre)||/\+\s*$/.test(pre);
  return{val:neg?-val:val,dec,neg,pre:pre.replace(/[-−+]/g,''),post,sign,group:/\d\.\d{3}/.test(tok)};
 };
 const fmtNum=(v,P)=>{
  const a=Math.abs(v),n=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:P.dec,maximumFractionDigits:P.dec,useGrouping:P.group||a>=1000}).format(a);
  const neg=v<0&&+a.toFixed(P.dec)!==0;
  return (neg?'-':P.sign?'+':'')+P.pre.replace(/^\s+/,m=>m)+n+P.post;
 };
 const keyOf=el=>{
  const par=el.parentElement,root=el.closest('[id]'),op=el.closest('.op');
  /* v53cw: os valores da operação (Banca, Stop Win, Stop Loss, Banca Final) ficam cada um numa caixinha com a mesma
     posição (#0@1), então a chave dos quatro era IGUAL: com os stops em R$ um "contava" a partir do valor do outro e o
     texto da v53cd regravava o final a cada quadro → os quatro brigavam sem parar (travava, números e brilho piscando). */
  const k=el.dataset.k||(el.dataset.vv53?'vv53-'+el.dataset.vv53:'');
  let ex='';
  if(!k&&par){const lab=par.querySelector(':scope > span,:scope > small');ex=(lab?lab.textContent.trim().slice(0,24):'')+'#'+[...par.children].indexOf(el)+'@'+(par.parentElement?[...par.parentElement.children].indexOf(par):0)}
  return (root?root.id:'')+'|'+(op?op.dataset.id:'')+'|'+k+'|'+ex;
 };
 const stop=el=>{if(el._nf){cancelAnimationFrame(el._nf.raf);el._nf=null}};
 const tween=(el,from,to,P,fromTxt)=>{
  const sp=Math.max(1,Math.min(10,+EP('cnt','sp')||5)),dur=Math.round(620*Math.sqrt(5/sp));
  const t0=performance.now(),st={raf:0};el._nf=st;
  const first=fromTxt;el._own=first;el.textContent=first;
  const tick=now=>{
   if(el._nf!==st||!el.isConnected)return;
   const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,4),v=from+(to-from)*e;
   const txt=k>=1?el._final:fmtNum(v,P);
   el._own=txt;el.textContent=txt;el._cur=v;
   if(k<1)st.raf=requestAnimationFrame(tick);else el._nf=null;
  };
  st.raf=requestAnimationFrame(tick);
 };
 const flash=(el,up)=>{
  if(!EF('flash')||!el.animate||!motionAllowed())return;
  /* v53au: o destaque não acumula mais (antes cada mudança SOMAVA outro brilho por cima — virava um "bloom" enorme
     em números que mudam várias vezes seguidas, como o zoom). Agora substitui o anterior e respeita um intervalo. */
  const now=performance.now();if(el._flT&&now-el._flT<350)return;el._flT=now;
  try{el._flA?.cancel()}catch(_){}
  const cs=getComputedStyle(document.documentElement),cw=(cs.getPropertyValue('--win')||'').trim()||'#2ecc71',cl=(cs.getPropertyValue('--loss')||'').trim()||'#ef5350';
  try{el._flA=el.animate([{filter:`brightness(${1+.14*eventClamp(EP('flash','pw'))/5*2}) drop-shadow(0 0 5px ${up?cw:cl})`},{filter:'brightness(1) drop-shadow(0 0 0 transparent)'}],{duration:Math.round(620*5/eventClamp(EP('flash','sp'))),easing:'ease-out'})}catch(_){}
 };
 const handle=el=>{
  if(!el.isConnected||el.closest('[hidden]')||el.children.length>0&&!el.matches('b,.mst'))return;
  if(el.closest('button,[role=toolbar],.hm53bar,.hm53h,[data-nofx]')||el.parentElement?.querySelector(':scope>input[type=range]'))return;   // números de controles (zoom, deslizadores) não piscam nem contam
  if(el.children.length)return;
  const txt=el.textContent;
  if(el._own!==undefined&&txt===el._own)return;       // escrita da própria animação
  const P=parse(txt);if(!P){LAST.delete(keyOf(el));return}
  const key=keyOf(el),prev=LAST.get(key);
  el._final=txt;
  LAST.set(key,{txt,P});
  if(!prev||!EF('cnt')||!motionAllowed())return;
  const from=el._nf&&el._cur!==undefined?el._cur:prev.P.val;
  if(prev.txt===txt&&!el._nf)return;
  if(prev.P.pre!==P.pre||prev.P.post!==P.post||Math.abs(P.val-from)<1e-9&&!el._nf)return;
  if(el.checkVisibility&&!el.checkVisibility({contentVisibilityAuto:true}))return;
  const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;
  stop(el);
  flash(el,P.val>=from);
  tween(el,from,P.val,P,fmtNum(from,P));
 };
 const flush=()=>{busy=true;try{queue.forEach(handle)}finally{queue.clear();busy=false}};
 return{
  init(){
   const main=document.querySelector('main');if(!main||!window.MutationObserver)return;
   // Registra os valores atuais sem animar.
   main.querySelectorAll(SEL).forEach(el=>{if(!el.children.length){const P=parse(el.textContent);if(P)LAST.set(keyOf(el),{txt:el.textContent,P})}});
   new MutationObserver(list=>{
    if(busy)return;
    for(const m of list){
     const add=n=>{if(n.nodeType!==1)return;if(n.matches(SEL))queue.add(n);n.querySelectorAll&&n.querySelectorAll(SEL).forEach(x=>queue.add(x))};
     if(m.type==='characterData'){const e=m.target.parentElement;if(e&&e.matches(SEL))queue.add(e)}
     else{if(m.target.nodeType===1&&m.target.matches(SEL)&&!m.target.children.length)queue.add(m.target);m.addedNodes.forEach(add)}
    }
    if(queue.size)flush();
   }).observe(main,{childList:true,characterData:true,subtree:true});
  }
 };
})();

/* ===== Seletores de horário, data e mês (antes em pickers.js; o servidor do site só entrega os arquivos da lista dele) ===== */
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

 /* segunda-feira da semana de uma data */
 const seg=v=>{const d=new Date(v+'T12:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return ymd(d)};

 function ensure(){
  if(pop)return;
  pop=document.createElement('div');
  pop.className='tp53';pop.setAttribute('popover','manual');pop.setAttribute('role','dialog');
  // Clicar na janela não tira o foco do campo (assim dá para continuar digitando).
  pop.addEventListener('mousedown',e=>e.preventDefault());
  pop.addEventListener('click',onPick);
  document.body.append(pop);
 }

 const foot=now=>`<div class="tp53-foot"><button type="button" tabindex="-1" data-tp="now">${now}</button>${inp?.required?'':'<button type="button" tabindex="-1" data-tp="clear">Limpar</button>'}<button type="button" tabindex="-1" data-tp="ok" class="primary">OK</button></div>`;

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
  const cur=inp.value,today=ymd(new Date()),max=inp.max,wk=inp.dataset.wk53!==undefined&&cur?seg(cur):''; // v53dp: respeita o max do campo; data-wk53 marca a semana inteira
  let cells='';
  for(let i=0;i<start;i++)cells+='<i></i>';
  for(let d=1;d<=days;d++){const v=y+'-'+pad(m+1)+'-'+pad(d);
   cells+=`<button type="button" tabindex="-1" data-d="${v}" class="${v===cur||wk&&seg(v)===wk?'on':''}${wk?' wk':''}${v===today?' today':''}"${max&&v>max?' disabled':''}>${d}</button>`}
  pop.setAttribute('aria-label','Escolher data');
  pop.innerHTML=`<div class="tp53-nav"><button type="button" tabindex="-1" data-nav="-1" aria-label="Mês anterior">‹</button><b>${MESES[m]} ${y}</b><button type="button" tabindex="-1" data-nav="1" aria-label="Próximo mês">›</button></div>`+
   `<div class="tp53-week">${['S','T','Q','Q','S','S','D'].map(x=>`<span>${x}</span>`).join('')}</div><div class="tp53-days">${cells}</div>`+foot('Hoje');
 }

 /* ---------- mês ---------- */
 function renderMonth(){
  const y=view.y,cur=inp.value,now=new Date(),nowV=now.getFullYear()+'-'+pad(now.getMonth()+1);
  pop.setAttribute('aria-label','Escolher mês');
  pop.innerHTML=`<div class="tp53-nav"><button type="button" tabindex="-1" data-nav="-12" aria-label="Ano anterior">‹</button><b>${y}</b><button type="button" tabindex="-1" data-nav="12" aria-label="Próximo ano">›</button></div>`+
   `<div class="tp53-months">${MES3.map((n,i)=>{const v=y+'-'+pad(i+1);return `<button type="button" tabindex="-1" data-mo="${v}" class="${v===cur?'on':''}${v===nowV?' today':''}"${inp.max&&v>inp.max?' disabled':''}>${n}</button>`}).join('')}</div>`+foot('Este mês');
 }

 function render(){
  pop.dataset.kind=kind;pop.classList.toggle('g53',!!inp?.dataset.ok53);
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

/* v53cd — campos da operação (Banca Atual, Stop Win, Stop Loss, Banca Final) viram UMA peça só com o card:
   o número fica como texto do próprio card (igual Meta de Lucro) e só vira caixa de digitar ao clicar no lápis
   (o mesmo lápis da Banca) ou no próprio número. Assim o card cresce inteiro, sem uma caixa separada por cima. */
(()=>{
 const SEL='#ops .t [data-f=b],#ops .t [data-f=w],#ops .t [data-f=l],#ops .t [data-f=f]';
 const fmtN=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
 const show=t=>{const f=t.dataset.f,v=String(t.value??'').trim();
  if(f==='b'){ /* v53cg: valor vem do cálculo da operação (R), não da caixa — a caixa às vezes ainda não foi preenchida e aparecia R$ 0,00 */
   const id=t.closest('.op')?.dataset.id,r=typeof R!=='undefined'&&Array.isArray(R)?R.find(x=>x.o.id===id):null;
   if(r&&Number.isFinite(+r.bank))return money(+r.bank);
   return t.readOnly&&v?v:money(+v||0);}
  if(v==='')return f==='f'?'a preencher':'—';
  if(f==='f')return money(+v);
  const m=t.parentElement?.querySelector('.mb')?.textContent.trim();
  return m==='%'?fmtN(v)+'%':money(+v);
 };
 function prep(t){
  const tile=t.closest('.t');if(!tile)return null;
  let b=tile.querySelector(':scope [data-vv53]');
  if(!b){
   tile.classList.add('pc53');
   b=document.createElement('b');b.className='vv53';b.dataset.vv53=t.dataset.f;
   if(t.dataset.f!=='b')b.title='Clique para editar';
   t.before(b);
   if(t.dataset.f!=='b'){
    const p=document.createElement('button');p.type='button';p.className='bank-pencil pen53';p.dataset.pen53='';
    p.title='Editar';p.setAttribute('aria-label','Editar '+(tile.querySelector('span')?.textContent||''));p.textContent='✎';
    t.after(p);
   }
  }
  return b;
 }
 function sync(){
  document.querySelectorAll(SEL).forEach(t=>{
   const b=prep(t);if(!b)return;const tile=b.closest('.t');
   const editing=t.dataset.f==='b'?!t.readOnly:tile.classList.contains('ed53');
   tile.classList.toggle('ed53',editing);
   /* v53cw: se o número está contando até esse mesmo valor (Números contando), deixa a animação terminar em vez de
      regravar o texto a cada quadro (a regravação reiniciava a contagem e o brilho sem parar). */
   if(!editing){const s=show(t);if(b.textContent!==s&&!(b._nf&&b._final===s))b.textContent=s;b.classList.toggle('mut53',t.dataset.f==='f'&&!String(t.value).trim())}
  });
 }
 let raf=0;const later=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;sync()})};
 function begin(tile){
  const t=tile.querySelector('[data-f=w],[data-f=l],[data-f=f]');if(!t)return;
  tile.classList.add('ed53');t.dataset.was53=t.value;
  t.focus({preventScroll:true});try{t.select()}catch(_){}
 }
 function end(tile){if(!tile?.classList.contains('ed53'))return;tile.classList.remove('ed53');later()}
 document.addEventListener('click',e=>{
  const p=e.target.closest?.('[data-pen53]');
  if(p){e.preventDefault();begin(p.closest('.t'));return}
  const v=e.target.closest?.('[data-vv53]');
  if(v&&v.dataset.vv53!=='b'){begin(v.closest('.t'));return}
  const ok=e.target.closest?.('[data-confirm-final]');
  if(ok)setTimeout(()=>end(ok.closest('.t')),0);
 });
 // Clicar num botão do próprio card (✓, %) não fecha a edição antes do clique valer (Safari não dá foco a botões).
 document.addEventListener('pointerdown',e=>{const tile=e.target.closest?.('.t.ed53');if(tile&&e.target.closest('button')){tile.dataset.hold53='1';setTimeout(()=>{delete tile.dataset.hold53},450)}},true);
 document.addEventListener('focusout',e=>{
  const t=e.target;if(!t?.matches?.('[data-f=w],[data-f=l],[data-f=f]'))return;const tile=t.closest('.t.pc53');if(!tile)return;
  setTimeout(()=>{if(tile.dataset.hold53||tile.contains(document.activeElement))return;end(tile)},0);
 });
 document.addEventListener('focusout',e=>{
  const tile=e.target?.closest?.('.t.ed53.pc53');if(!tile||!e.target.matches('button'))return;
  setTimeout(()=>{const t=tile.querySelector('[data-f=w],[data-f=l],[data-f=f]');if(!tile.contains(document.activeElement)&&!tile.dataset.hold53)end(tile)},0);
 });
 document.addEventListener('keydown',e=>{
  const t=e.target;if(!t?.matches?.('[data-f=w],[data-f=l],[data-f=f]'))return;const tile=t.closest('.t.ed53');if(!tile)return;
  if(e.key==='Escape'&&t.dataset.f!=='f'){t.value=t.dataset.was53??t.value;t.dispatchEvent(new Event('input',{bubbles:true}));t.blur()}
  else if(e.key==='Enter'&&t.dataset.f!=='f')t.blur();
  else if(e.key==='Enter'&&t.dataset.f==='f')setTimeout(()=>{if(t.dataset.draft!=='1')t.blur()},0);
 });
 ['input','change','click','keyup'].forEach(k=>document.addEventListener(k,later));
 /* v53cg: toda vez que os números da operação são recalculados, o texto acompanha */
 try{if(typeof upd==='function'&&!upd.v53cg){const u0=upd;upd=function(...a){const x=u0.apply(this,a);later();return x};upd.v53cg=1}}catch(_){}
 const start=()=>{const ops=document.getElementById('ops');if(!ops)return setTimeout(start,300);
  new MutationObserver(later).observe(ops,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-paint-key','class']});
  later()};
 start();
})();
