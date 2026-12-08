/* Controle de Banca · motion.js
   Sistema de movimento: entrada, saída, FLIP, painéis, grupos e operações (abrir/fechar).
   Os arquivos são carregados em ordem pelo index.html e compartilham o escopo global. */
/* =====================================================================================================
   v4 · SISTEMA DE MOVIMENTO ÚNICO
   Todo movimento do site (criar, excluir, deslocar vizinhos, abas, avisos, diálogos, painéis) usa as
   mesmas peças do "jelly" dos quadradinhos:
     1) FADE      – opacidade em camada própria, termina antes do movimento;
     2) BLUR      – desfoque que entra/sai junto (nunca corta seco);
     3) MOLA      – chega, aperta/estica (squash & stretch) e assenta; a saída é o espelho da entrada;
     4) VIZINHOS  – quem fica desliza para o novo lugar (FLIP) em vez de pular.
   O tempo vem de UMA fórmula (MOT.time) ligada à velocidade da "Entrada de novos elementos".
   ===================================================================================================== */
const MOT={
 out:'cubic-bezier(.2,.8,.2,1)',
 in:'cubic-bezier(.4,0,.7,.4)',
 io:'cubic-bezier(.4,0,.2,1)',
 spring:'cubic-bezier(.2,.9,.3,1.08)',
 time(speed,depth){return Math.max(130,Math.min(700,Math.round(275*Math.sqrt(5/eventClamp(speed))*(1+(eventClamp(depth)-5)*.035))))},
 // Quanto o elemento "estica" no jelly: no máximo ~13px, seja um botão ou um painel grande.
 amp(el,compact){const s=Math.max(el.offsetWidth||0,el.offsetHeight||0,60);return Math.max(.012,Math.min(compact?.05:.035,13/s))},
 chartBox:el=>!!el.matches?.('.box:has(.ch canvas)'),
 reduced:()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),
 cancel(list){(list||[]).forEach(a=>{try{a.cancel()}catch(_){}})},
 // Pontos de mola: pico (estica) e retorno (aperta) — o mesmo ritmo do bancaDotJelly.
 /* v53bk: sem 'jelly' (esticar/apertar) no fim dos movimentos — ele deformava bordas e números */
 settle(rest,a){return []},
 // Mesmos pontos, mas nas variáveis registradas usadas pelas caixas de gráfico (ver style.css, .flip-live).
 settleVars(a){return []},
};
if(typeof structuredClone!=='function')window.structuredClone=v=>JSON.parse(JSON.stringify(v));

const TMO=new Set();

/* Trava de cliques durante uma saída: o elemento que sai deixa de receber o mouse, e sem isso
   cliques rápidos "atravessavam" para o vizinho que sobe (apagando ou dividindo outra operação). */
let UI_LOCK={until:0,root:null};
function lockClicks(root,ms){UI_LOCK={until:performance.now()+ms,root:root||document.body}}
document.addEventListener('click',e=>{
 if(performance.now()>=UI_LOCK.until)return;
 const t=e.target;
 if(!(t instanceof Element)||!UI_LOCK.root||!UI_LOCK.root.contains(t))return;
 if(t.closest('button,select,input,textarea,label,[data-tg],[data-mo],summary,[data-x],[data-sp]')){e.preventDefault();e.stopImmediatePropagation()}
},true);

/* v3.5.16 — entrada suave APENAS para elementos novos (não para rerenderizações).
   WAAPI compõe movimento e opacidade sem atrasar a navegação nem reiniciar o float. */
/* v3.5.20 — entradas e saídas WAAPI independentes, inclusive com perspectiva 3D.
   Não reiniciar animações de elementos antigos nem animar elementos invisíveis. */
const EVENT_DIRECTIONS=['left','right','top','bottom'];
const eventClamp=(n,min=1,max=10)=>Math.max(min,Math.min(max,Number(n)||min));
const eventDir=x=>EVENT_DIRECTIONS.includes(x)?x:'left';
function eventVector(dir,distance){return ({left:[-distance,0],right:[distance,0],top:[0,-distance],bottom:[0,distance]})[eventDir(dir)]}
function eventTilt(dir,deg){return dir==='left'?`rotateY(${-deg}deg)`:dir==='right'?`rotateY(${deg}deg)`:dir==='top'?`rotateX(${deg}deg)`:`rotateX(${-deg}deg)`}
function eventOrigin(dir){return ({left:'left center',right:'right center',top:'center top',bottom:'center bottom'})[eventDir(dir)]}
function animateJustCreated(el,delay=0,compact=false){
 if(!el||!el.isConnected||!el.animate||!EF('ent')||MOT.reduced()||el.closest('[hidden],.mg.col'))return;
 const opt=S.set.fx.ef.ent||{},power=eventClamp(opt.pw),depth=eventClamp(opt.sz),dir=eventDir(opt.dir),style=opt.ty||'rise';
 const time=MOT.time(opt.sp,depth),wait=Math.min(250,Math.round(delay*.78));
 const distance=((compact?10:18)+power*2.8)*(compact?.65:1),z=20+depth*22+power*3;
 const persp=Math.max(280,1300-depth*80),tilt=Math.min(178,38+power*8+depth*5),P=`perspective(${persp}px)`;
 const [dx,dy]=eventVector(dir,distance*1.45),sgn=dir==='left'||dir==='top'?-1:1;
 const deep=['zoom','cube','door','fold','portal','spiral','flip3d','pop3d','slide3d'].includes(style);
 const a=MOT.amp(el,compact)*(deep?1.25:1);
 const FROM={
  rise:`translate3d(0,${distance}px,0)`,
  fade:null,
  left:`translate3d(${-distance*1.6}px,0,0)`,
  right:`translate3d(${distance*1.6}px,0,0)`,
  zoom:`scale(${Math.max(.62,1-power*.034)})`,
  flip:`${P} rotateX(${8+power*2}deg) translate3d(0,${distance*.55}px,0)`,
  cube:`${P} ${eventTilt(dir,tilt)} translate3d(${dx*.6}px,${dy*.6}px,${-z}px) scale(.84)`,
  door:`${P} ${eventTilt(dir,Math.min(86,tilt))} translateZ(${-z*.6}px)`,
  fold:`${P} ${eventTilt(dir,Math.min(88,60+power*2))} scale(.86)`,
  portal:`${P} translate3d(${dx*.4}px,${dy*.4}px,${-z*2.6}px) scale(.45) rotateZ(${sgn}deg)`,
  spiral:`${P} ${eventTilt(dir,Math.min(98,tilt))} rotateZ(${sgn}deg) translateZ(${-z*1.6}px) scale(.6)`,
  flip3d:`${P} ${eventTilt(dir,180-(11-power*.6))} translateZ(${-z}px) scale(.85)`,
  pop3d:`${P} translate3d(${dx}px,${dy}px,${-z*2}px) scale(.64)`,
  slide3d:`${P} translate3d(${dx*1.7}px,${dy*1.7}px,${-z}px) ${eventTilt(dir,Math.min(68,tilt*.65))}`
 };
 const from=style in FROM?FROM[style]:FROM.rise;
 const base={duration:time,delay:wait,fill:'backwards'};
 const anims=[];
 try{
  if(MOT.chartBox(el)){
   // Caixas de gráfico não aceitam transform (regra anti-salto no CSS): o mesmo jelly passa pelas
   // variáveis registradas, aplicadas só enquanto .flip-live estiver presente.
   const lateral=style==='left'||style==='right',s0=1;
   const x0=lateral?(style==='left'?-1:1)*distance*1.6:0,y0=from===null||lateral?0:distance;
   el.classList.add('flip-live');
   anims.push(el.animate([
    {offset:0,'--flip-x':x0+'px','--flip-y':y0+'px','--flip-sx':s0,'--flip-sy':s0,easing:'cubic-bezier(.22,.8,.3,1)'},
    ...MOT.settleVars(a),
    {offset:1,'--flip-x':'0px','--flip-y':'0px','--flip-sx':1,'--flip-sy':1}
   ],{...base,easing:'linear'}));
  }else if(from!==null){
   anims.push(el.animate([
    {offset:0,transform:from,easing:'cubic-bezier(.22,.8,.3,1)'},
    ...MOT.settle('translate3d(0,0,0)',a),
    {offset:1,transform:'none'}
   ],{...base,easing:'linear',composite:'replace'}));
  }
  // Fade e blur em camadas próprias: terminam antes do movimento, como nos quadradinhos.
  anims.push(el.animate([{opacity:0},{opacity:1}],{...base,duration:Math.round(time*.62),easing:'cubic-bezier(.3,.6,.4,1)'}));
  /* v53bk: sem desfoque na entrada — deixava os números borrados/distorcidos enquanto entravam */
 }catch(_){MOT.cancel(anims);el.classList.remove('flip-live');return}
 const clean=()=>{el.classList.remove('flip-live')};
 Promise.allSettled(anims.map(x=>x.finished)).then(clean);
 return anims[0];
}


/* Partículas da exclusão: desenhadas pelo motor único (particles.js) num canvas FIXO por cima da página,
   então nenhum overflow de mês/dia/caixa consegue cortá-las. Formato, cores, bloom e gravidade vêm de
   Personalizar → Animações → Exclusão. Não alteram dados nem o scroll. */
function burstExitParticles(el,style='spark',power=5,depth=5,dir='left'){
 if(style==='none'||!el?.isConnected)return;
 PFX.burstRect(el,dir);
}
/* Ciclo de vida unificado: transformação 3D + fade terminal independente +
   contração de layout. O commit só ocorre após o desaparecimento visual. */
/* ===== Movimento suave: o que mudava de lugar "teleportando" agora desliza com blur de deslocamento =====
   Usa a propriedade independente `translate` com composite:add, entao nao briga com as flutuacoes (fl2/boxFly)
   e termina sem salto. Elementos que nao mudaram de lugar nao recebem nada. */
const FLIP_SEL='[data-w],[data-di-id],.fr[data-id],.grow[data-id],#games [data-gm],[data-pgoal],#ops .op[data-id],#ops .mh[data-mo]';
const FLIP_RUN=new WeakMap();
function flipKey(el){
 const d=el.dataset;
 const base=d.w||d.diId||d.pgoal||d.gm||d.mo||d.id;if(!base)return '';
 return (el.classList.contains('op')?'op:':el.classList.contains('fr')?'fr:':el.classList.contains('grow')?'gr:':d.mo?'mh:':'')+base;
}
function flipCapture(){try{window.LY53_DROP&&window.LY53_DROP()}catch(_){}
 if(!motionAllowed())return null;
 const sx=scrollX,sy=scrollY,vh=innerHeight,snap=new Map();
 document.querySelectorAll(FLIP_SEL).forEach(el=>{
  if(el.dataset.exiting==='1')return;
  // Não medir o que está fora da tela "congelado" (content-visibility): medir forçaria desenhar tudo.
  if(el.checkVisibility&&!el.checkVisibility({contentVisibilityAuto:true}))return;
  const r=el.getBoundingClientRect();
  if(!r.width||!r.height||r.bottom<-320||r.top>vh+320)return;
  const k=flipKey(el);if(k)snap.set(k,{x:r.left+sx,y:r.top+sy});
 });
 return snap;
}
function flipRelease(snap){
 if(!snap||!snap.size)return;
 const sx=scrollX,sy=scrollY,vh=innerHeight;let n=0;
 document.querySelectorAll(FLIP_SEL).forEach(el=>{
  if(n>=44||el.dataset.exiting==='1'||!el.animate)return;
  const b=snap.get(flipKey(el));if(!b)return;
  if(el.checkVisibility&&!el.checkVisibility({contentVisibilityAuto:true}))return;
  const r=el.getBoundingClientRect();
  if(!r.width||!r.height||r.bottom<-320||r.top>vh+320)return;
  // Com a "Escala da interface" (zoom) o deslocamento medido na tela é dividido pela escala.
  const zf=window.UI_ZOOM||1,dx=(b.x-(r.left+sx))/zf,dy=(b.y-(r.top+sy))/zf,dist=Math.hypot(dx,dy);
  if(dist<2||dist>1600)return;
  n++;
  const old=FLIP_RUN.get(el);if(old)old.forEach(a=>{try{a.cancel()}catch(_){}});
  const dur=Math.round(Math.min(560,300+dist*.45)),blur=Math.min(5.5,1.4+dist/55);
  try{
   el.classList.add('flip-live');
   const move=el.animate([{translate:`${dx}px ${dy}px`,'--flip-x':`${dx}px`,'--flip-y':`${dy}px`},{translate:'0px 0px','--flip-x':'0px','--flip-y':'0px'}],
     {duration:dur,easing:'cubic-bezier(.22,.8,.3,1)',composite:'add'});   // v53bk: sem passar do ponto
   /* v53bk: sem desfoque/esmaecer enquanto anda — bordas e números ficavam borrados e "pulsando" */
   const mist={cancel(){}};
   FLIP_RUN.set(el,[move,mist]);
   const clean=()=>{if(FLIP_RUN.get(el)&&FLIP_RUN.get(el)[0]===move){FLIP_RUN.delete(el);el.classList.remove('flip-live')}};
   move.finished.then(clean,clean);
  }catch(_){}
 });
}
function flipRun(fn){try{window.LY53_DROP&&window.LY53_DROP()}catch(_){}const snap=flipCapture();try{return fn()}finally{try{flipRelease(snap)}catch(_){}}}
/* Entrada de página/aba/mês/painel: fade + blur + deslize com mola leve (mesmo "jelly", em escala menor). */
function softEnter(el,{dy=14,dx=0,blur=5,duration=340}={}){
 if(!el||!el.animate||!motionAllowed())return;
 try{
  MOT.cancel(el._softIn);
  const b={duration,fill:'backwards'};
  el._softIn=[
   el.animate([{opacity:0},{opacity:1}],{...b,duration:Math.round(duration*.7),easing:'cubic-bezier(.3,.6,.4,1)'}),
   el.animate([{translate:`${dx}px ${dy}px`},{translate:'0px 0px'}],{...b,easing:MOT.out,composite:'add'})
  ];
 }catch(_){}
}

/* Painéis do cronômetro (⏱) e de Dividir operação: abrem/fecham com altura, fade, blur e entrada escalonada
   dos itens. Cliques rápidos continuam do ponto em que o painel está (sem pulo). */
const panelOpen=el=>!el.hidden&&el.dataset.closing!=='1';
function togglePanel(el,show){
 if(!el)return;
 if(show===undefined)show=!panelOpen(el);
 try{window.LY53_DROP&&window.LY53_DROP()}catch(_){}
 const wasShown=!el.hidden,h0=wasShown?el.getBoundingClientRect().height:0,o0=wasShown?+getComputedStyle(el).opacity:0;
 (el._pa||[]).forEach(a=>{try{a.cancel()}catch(_){}});el._pa=null;delete el.dataset.closing;el.style.overflow='';
 const done=()=>{const pa=el._pa||[];el.style.overflow='';el._pa=null;if(!show){el.hidden=true;delete el.dataset.closing}pa.forEach(a=>{try{a.cancel()}catch(_){}})};
 if(!el.animate||!motionAllowed()){el.hidden=!show;return}
 if(show){
  el.hidden=false;
  const cs=getComputedStyle(el),H=el.getBoundingClientRect().height;
  const full={height:H+'px',paddingTop:cs.paddingTop,paddingBottom:cs.paddingBottom,marginBottom:cs.marginBottom,borderTopWidth:cs.borderTopWidth,borderBottomWidth:cs.borderBottomWidth};
  const zero={height:Math.min(h0,H)+'px',paddingTop:h0?cs.paddingTop:'0px',paddingBottom:h0?cs.paddingBottom:'0px',marginBottom:h0?cs.marginBottom:'0px',borderTopWidth:h0?cs.borderTopWidth:'0px',borderBottomWidth:h0?cs.borderBottomWidth:'0px'};
  el.style.overflow='hidden';
  // v49: sem desfoque (filter:blur) no painel e nos itens — o texto ficava "em baixa resolução" durante a abertura
  // e só ficava nítido no fim, num estalo. Agora abre com altura + fade + leve deslize, texto nítido o tempo todo,
  // e os itens começam quase juntos (antes cada um esperava 45 ms a mais: parecia atraso).
  /* v53bm: só altura + fade (sem deslizar em frações de pixel — as bordas finas dos cartões do painel ficavam borradas) */
  const box=el.animate([{...zero,opacity:o0},{...full,opacity:1}],{duration:340,easing:'cubic-bezier(.22,.8,.3,1)'});
  const kids=[];   // v53bo: itens sem animação própria (cada um virava uma camada e os cantos 'piscavam' no fim)
  el._pa=[box,...kids];box.onfinish=done;box.oncancel=()=>{el.style.overflow=''};
 }else{
  el.dataset.closing='1';el.style.overflow='hidden';
  const cs=getComputedStyle(el),H=el.getBoundingClientRect().height;
  const box=el.animate([{height:H+'px',paddingTop:cs.paddingTop,paddingBottom:cs.paddingBottom,marginBottom:cs.marginBottom,borderTopWidth:cs.borderTopWidth,borderBottomWidth:cs.borderBottomWidth,opacity:1},
   {height:'0px',paddingTop:'0px',paddingBottom:'0px',marginBottom:'0px',borderTopWidth:'0px',borderBottomWidth:'0px',opacity:0}],{duration:240,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});
  el._pa=[box];box.onfinish=done;
 }
}
function animateRemoval(el,commit,lockRoot){
 if(typeof commit!=='function')return;
 if(el?.dataset.exiting==='1')return;
 if(!el||!el.isConnected||!EF('exit')||!el.animate||el.closest('[hidden]')||MOT.reduced()){commit();return}
 const opt=S.set.fx.ef.exit||{},style=opt.ty||'implode',power=eventClamp(opt.pw),depth=eventClamp(opt.sz),dir=eventDir(opt.dir);
 const r=el.getBoundingClientRect();if(!r.width||!r.height){commit();return}
 el.dataset.exiting='1';el.setAttribute('aria-hidden','true');
 el.querySelectorAll('button').forEach(b=>b.disabled=true);
 const persp=Math.max(280,1250-depth*82),z=25+depth*23+power*6,dist=15+power*8+depth*3,P=`perspective(${persp}px)`;
 const [dx,dy]=eventVector(dir,dist),pivot=eventOrigin(dir),sgn=dir==='left'||dir==='top'?-1:1;
 // A saída tem EXATAMENTE o tempo da entrada configurada (nunca mais lenta, nunca mais rápida).
 const enterOpt=S.set.fx.ef.ent||{},time=MOT.time(enterOpt.sp,enterOpt.sz),a=MOT.amp(el)*1.3;
 const TO={
  implode:`${P} translateZ(${-z*2.6}px) scale(${Math.max(.08,.25-power*.018)}) ${eventTilt(dir,Math.min(65,power*4+depth*2))}`,
  dust:`${P} translateZ(${-z}px) scale(.55)`,
  shrink:`scale(${Math.max(.03,.18-power*.012)})`,
  fold:`${P} ${eventTilt(dir,Math.min(89,55+power*3))} translateZ(${-z}px) scale(.87)`,
  slide:`${P} translate3d(${dx*2.3}px,${dy*2.3}px,${-z*.5}px) ${eventTilt(dir,Math.min(38,power*2+depth))}`,
  vortex:`${P} translateZ(${-z*2}px) ${eventTilt(dir,Math.min(100,40+power*5))} rotateZ(${sgn*70}deg) scale(.14)`,
  fade:'translate3d(0,6px,0) scale(.992)'
 };
 const to=TO[style]||TO.implode,isFade=style==='fade';
 lockClicks(lockRoot||el.closest('main>section')||document.body,time+200);
 burstExitParticles(el,opt.particles||'spark',power,depth,dir,time,opt);
 el.style.transformOrigin=pivot;el.style.pointerEvents='none';
 let finished=false;
 const done=()=>{if(finished)return;finished=true;flipRun(()=>commit())};
 const anims=[];
 try{
  if(MOT.chartBox(el)){
   const lateral=dir==='left'||dir==='right',k=isFade?.97:.8;
   el.classList.add('flip-live');
   anims.push(el.animate([
    {offset:0,'--flip-x':'0px','--flip-y':'0px','--flip-sx':1,'--flip-sy':1,easing:'cubic-bezier(.3,0,.5,1)'},
    {offset:.22,'--flip-x':'0px','--flip-y':'0px','--flip-sx':1+a,'--flip-sy':1-a*.85,easing:'cubic-bezier(.4,0,.6,1)'},
    {offset:.46,'--flip-x':'0px','--flip-y':'0px','--flip-sx':1-a*.7,'--flip-sy':1+a*.8,easing:'cubic-bezier(.5,0,.8,.6)'},
    {offset:1,'--flip-x':(lateral?dx*1.6:0)+'px','--flip-y':(lateral?0:dy*1.6)+'px','--flip-sx':k,'--flip-sy':k}
   ],{duration:time,easing:'linear',fill:'forwards'}));
  }else{
   // Espelho da entrada: infla de lado, aperta, e então segue para o destino do estilo escolhido.
   anims.push(el.animate(isFade?[
    {offset:0,transform:'none',easing:MOT.in},{offset:1,transform:to}
   ]:[
    {offset:0,transform:'none',easing:'cubic-bezier(.3,0,.5,1)'},
    {offset:.22,transform:`scale(${1+a},${1-a*.85})`,easing:'cubic-bezier(.4,0,.6,1)'},
    {offset:.46,transform:`scale(${1-a*.7},${1+a*.8})`,easing:'cubic-bezier(.5,0,.8,.6)'},
    {offset:1,transform:to}
   ],{duration:time,easing:'linear',fill:'forwards',composite:'replace'}));
  }
  // Fade e blur em camadas próprias, o fade termina junto com o movimento (sem corte).
  anims.push(el.animate([{opacity:1,offset:0},{opacity:.9,offset:.3},{opacity:0,offset:1}],{duration:time,easing:'cubic-bezier(.4,0,.8,.6)',fill:'forwards',composite:'replace'}));
  anims.push(el.animate([{filter:'blur(0px)'},{filter:'blur(4.5px)'}],{duration:time,easing:MOT.in,fill:'forwards',composite:'add'}));
  Promise.allSettled(anims.map(x=>x.finished)).then(done,done);
  // Salvaguarda: se o navegador suspender a animação, a exclusão ainda termina.
  setTimeout(()=>{if(!finished)done()},time+110);
 }catch(_){MOT.cancel(anims);done()}
}
let PREVIEW_TOKEN=0;
function previewMotion(mode){
 const slot=document.getElementById(mode==='create'?'previewCreateSlot':'previewDeleteSlot');if(!slot)return;
 // Prévia local: não cria registros e não altera os dados salvos. Cada toque cancela a prévia anterior.
 const token=++PREVIEW_TOKEN;
 slot.querySelectorAll('.motion-preview-card').forEach(c=>{c.getAnimations().forEach(a=>a.cancel());c.remove()});
 const el=document.createElement('div');el.className='motion-preview-card';el.innerHTML='<strong>Exemplo de operação</strong><span> R$ 150,00 · movimento visual</span>';
 slot.append(el);
 if(mode==='create'){animateJustCreated(el);return}
 // Saída: o cartão aparece parado por um instante e sai pelo mesmo caminho das exclusões reais.
 setTimeout(()=>{if(token!==PREVIEW_TOKEN||!el.isConnected)return;animateRemoval(el,()=>el.remove())},340);
}
/* v3.5.26 - Um único relógio para entrar e sair. Os títulos são animados
   sozinhos (sem scale dos campos). Uma edição de dia nunca anima o mês antigo. */
function groupMotionDuration(){
 const v=S.set.fx?.ef?.ent||{};
 return Math.max(115,Math.min(210,Math.round(175*Math.sqrt(5/eventClamp(v.sp||5)))));
}
function opMotionDuration(){
 const v=S.set.fx?.ef?.ent||{},speed=eventClamp(v.sp),depth=eventClamp(v.sz);
 return Math.max(130,Math.min(700,Math.round(275*Math.sqrt(5/speed)*(1+(depth-5)*.035))));
}
function motionAllowed(){return S.set.anim!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;}
function groupMotion(header,enter=true,delay=0){
 if(!header?.isConnected||!header.animate||!motionAllowed())return Promise.resolve();
 const power=eventClamp(S.set.fx?.ef?.ent?.pw||5),dy=Math.min(18,5+power*1.1);
 const rest={opacity:1,transform:'translate3d(0,0,0)',filter:'blur(0px)'},away={opacity:0,transform:`translate3d(0,${dy}px,0)`,filter:'blur(3px)'};
 try{
  const a=header.animate(enter?[away,rest]:[rest,away],{duration:groupMotionDuration(),delay,easing:enter?MOT.out:MOT.in,fill:'both'});
  return a.finished.then(()=>{if(enter)a.cancel();else header.style.visibility='hidden'},()=>{});
 }catch(_){return Promise.resolve()}
}
function animateNewGroupHeaders(previous){
 // v52: "Entrada de novos elementos" desligada = grupos novos aparecem sem animação.
 if(!EF('ent'))return;
 if(!previous||!document.querySelector('#t-ops:not([hidden])'))return;
 if(document.documentElement.dataset.treeBulk==='1')return; // Expandir/Recolher tudo: troca instantânea
 const vh=innerHeight;
 const added=[...document.querySelectorAll('#ops .mh[data-mo]')]
   .filter(h=>!previous.has(h.dataset.mo))
   // v28: só anima o que está na tela. Ao carregar um histórico longo, centenas de cabeçalhos
   // entravam em cascata (i*38 ms = até ~24 s de animações simultâneas segurando o compositor).
   .filter(h=>{if(h.closest('.mg.col > .mc2'))return false;const r=h.getBoundingClientRect();return r.height>0&&r.bottom>-80&&r.top<vh+80})
   .slice(0,24)
   .sort((a,b)=>+a.parentElement.className.match(/lv(\d)/)?.[1]-+b.parentElement.className.match(/lv(\d)/)?.[1]);
 // Pequena cascata, sem multiplicar a duração total a cada novo ancestral.
 added.forEach((h,i)=>groupMotion(h,true,i*38));
}
function animateNewOpBatch(ids){
 if(!ids?.length)return;
 const nodes=[...document.querySelectorAll('#ops .op[data-id]')];
 ids.forEach((id,i)=>animateJustCreated(nodes.find(e=>e.dataset.id===id),85+i*32));
}
function exitGroupTargets(opElement,destinationDate=null){
 const day=opElement?.closest('.mg.lv3');
 const month=day?.parentElement.closest('.mg.lv2');
 const year=month?.parentElement.closest('.mg.lv1');
 const onlyDay=day?.querySelectorAll('.op[data-id]').length===1;
 const oldDate=day?.querySelector(':scope > .mh')?.dataset.mo?.slice(1)||'';
 const onlyMonth=onlyDay&&month?.querySelectorAll('.mg.lv3').length===1&&(!destinationDate||oldDate.slice(0,7)!==destinationDate.slice(0,7));
 const onlyYear=onlyMonth&&year?.querySelectorAll('.mg.lv2').length===1&&(!destinationDate||oldDate.slice(0,4)!==destinationDate.slice(0,4));
 return [onlyDay&&day,onlyMonth&&month,onlyYear&&year].filter(Boolean)
   .map(g=>g.querySelector(':scope > .mh')).filter(Boolean);
}
/* Saída genuinamente sequencial: operação -> dia -> mês -> ano.
   Cada passo termina antes do próximo começar. Somente os ancestrais que
   efetivamente desaparecerão entram na lista; os demais não animam. */
function animateExitStep(node,header,duration){
 if(!node?.isConnected||!node.animate)return Promise.resolve();
 const height=node.getBoundingClientRect().height;
 const margin=getComputedStyle(node).marginBottom;
 node.classList.add('banca-leaving');
 const jobs=[];
 try{
  // A contração atua no contêiner, NUNCA nos campos dentro dele.
  const collapse=node.animate([
   {height:height+'px',marginBottom:margin},
   {height:'0px',marginBottom:'0px'}
  ],{duration,easing:'cubic-bezier(.45,0,.72,.55)',fill:'forwards'});
  jobs.push(collapse.finished);
  const visual=(header||node).animate([
   {opacity:1,transform:'translate3d(0,0,0)'},
   {opacity:0,transform:'translate3d(0,-6px,0)'}
  ],{duration,easing:'cubic-bezier(.4,0,.8,.5)',fill:'forwards'});
  jobs.push(visual.finished);
 }catch(_){return Promise.resolve()}
 return Promise.allSettled(jobs);
}
function animateOperationExit(el,commit0,destinationDate=null){
 if(!el||!el.isConnected||el.dataset.exiting==='1')return;
 let committed=false;const commit=()=>{if(committed)return;committed=true;commit0()};
 if(!motionAllowed()||!el.animate){commit();return;}
 // v52: "Exclusão de elementos" desligada = a operação sai na hora (antes ainda encolhia e sumia animada).
 if(!EF('exit')){commit();return;}
 if(EF('exit')){
  // Mesmo estilo/força/direção/velocidade escolhidos em Personalizar → Animações → Saída.
  const heads=exitGroupTargets(el,destinationDate),ent=S.set.fx?.ef?.ent||{};
  const time=MOT.time(ent.sp,ent.sz),levelMs=Math.max(70,Math.min(125,Math.round(groupMotionDuration()*.64)));
  const root=document.getElementById('t-ops');
  try{fadeOutOperationDots(el.dataset.id,time)}catch(_){}
  animateRemoval(el,()=>{
   if(!heads.length){commit();return}
   // Último do dia/mês/ano: o grupo vazio sai depois, em sequência.
   void (async()=>{try{for(const h of heads)await animateExitStep(h.parentElement,h,levelMs)}finally{commit()}})().catch(commit);
  },root);
  lockClicks(root,time+heads.length*levelMs+260);
  setTimeout(commit,time+heads.length*levelMs+700);
  return;
 }
 el.dataset.exiting='1';el.setAttribute('aria-hidden','true');el.style.pointerEvents='none';
 const heads=exitGroupTargets(el,destinationDate);
 // Cada nível deve ser mais curto que sua entrada; não acumulamos timeouts.
 const operationMs=Math.max(105,Math.min(210,Math.round(opMotionDuration()*.68)));
 const levelMs=Math.max(70,Math.min(125,Math.round(groupMotionDuration()*.64)));
 let done=false;
 const finish=()=>{if(done)return;done=true;commit()};
 const stages=[{node:el,header:null,duration:operationMs},
  ...heads.map(head=>({node:head.parentElement,header:head,duration:levelMs}))];
 const exit=S.set.fx?.ef?.exit||{};
 try{
  if(exit.particles&&exit.particles!=='none'&&EF('exit'))
   burstExitParticles(el,exit.particles,eventClamp(exit.pw),eventClamp(exit.sz),eventDir(exit.dir),operationMs,exit);
 }catch(_){}
 // Mantém a remoção do indicador vinculada apenas ao ID da operação afetada.
 void (async()=>{
  try{
   const dots=fadeOutOperationDots(el.dataset.id,operationMs);
   await Promise.allSettled([animateExitStep(el,null,operationMs),dots]);
   // A próxima etapa só começa DEPOIS de terminar a anterior.
   for(const {node,header,duration} of stages.slice(1))
    await animateExitStep(node,header,duration);
  }finally{finish()}
 })().catch(finish);
 // Salvaguarda para abas suspensas pelo navegador, nunca a cadência normal.
 setTimeout(finish,operationMs+heads.length*levelMs+500);
}
const GROUP_COLLAPSE=new WeakMap();
/* v42: o conteúdo de um grupo recolhido é descartado com o navegador ocioso (antes era no mesmo quadro em que
   a animação terminava, e apagar centenas de elementos ali dava um tranco no fim do recolher). */
function dropGroupLater(el){const run=()=>dropGroupContent(el);if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1500});else setTimeout(run,300)}
function revealHeight(el,expanded,onFinish){
 if(!el)return;
 const wrap=el.querySelector(':scope > .mc2');if(!wrap)return;
 const previous=GROUP_COLLAPSE.get(el),from=wrap.getBoundingClientRect().height;
 previous?.animation?.cancel();previous?.unreal?.();
 // v28: o conteúdo de um grupo recolhido não existe no DOM; é criado aqui, antes de medir a altura.
 if(expanded)ensureGroupContent(el);
 // Expandido enquanto anima: altura natural é calculada sem alterar a largura.
 el.classList.remove('col');
 wrap.style.removeProperty('height');
 // v45: mede com o conteúdo desenhado de verdade. Dias e operações usam content-visibility:auto, e logo após
 // serem montados o navegador usa o tamanho ESTIMADO (64/72 px): a animação mirava 146 px num ano de 408,
 // parava mostrando a operação cortada e depois pulava. A classe vale até o fim da animação.
 el.classList.add('mg-anim');
 const real=expanded?[...wrap.querySelectorAll('.mg,.op')].slice(0,30):[];real.forEach(x=>x.classList.add('cv-real'));
 const unreal=()=>real.forEach(x=>x.classList.remove('cv-real'));
 let to=expanded?wrap.scrollHeight:0;
 /* v43: só a parte VISÍVEL anima. Num mês alto (com um dia aberto) a borda de baixo ficava fora da tela: por
    ~0,3 s nada parecia acontecer e no fim tudo abaixo pulava de uma vez. Agora o que está abaixo da tela
    some/aparece direto (ninguém vê) e a animação mostra só o trecho visível, começando no clique. */
 const top=wrap.getBoundingClientRect().top,vis=Math.max(0,innerHeight-top)+24;
 let fromA=from,toA=to;
 if(top>=innerHeight){fromA=toA=0}            // inteiro abaixo da tela: sem animação
 else if(top>=0){fromA=Math.min(from,vis);toA=Math.min(to,vis)}
 if(!motionAllowed()||!wrap.animate||Math.abs(toA-fromA)<1){
  GROUP_COLLAPSE.delete(el);el.classList.remove('mg-anim');unreal();
  el.classList.toggle('col',!expanded);wrap.style.removeProperty('height');if(!expanded)dropGroupLater(el);onFinish?.();return;
 }
 const entry={animation:null,unreal};GROUP_COLLAPSE.set(el,entry);
 const animation=wrap.animate([{height:fromA+'px'},{height:toA+'px'}],
   {duration:groupMotionDuration(),easing:expanded?'cubic-bezier(.2,.8,.25,1)':'cubic-bezier(.4,0,.2,1)',fill:'both'});
 entry.animation=animation;
 const finish=()=>{
  if(GROUP_COLLAPSE.get(el)!==entry)return;
  GROUP_COLLAPSE.delete(el);el.classList.toggle('col',!expanded);el.classList.remove('mg-anim');unreal();
  wrap.style.removeProperty('height');animation.cancel();if(!expanded)dropGroupLater(el);onFinish?.();
 };
 animation.finished.then(finish,finish);
}
function toggleGroup(el){
 if(!el)return;
 const key=el.querySelector(':scope > .mh')?.dataset.mo;if(!key)return;
 const expanded=COL.has(key); // expanding a currently collapsed group
 expanded?COL.delete(key):COL.add(key);
 revealHeight(el,expanded);
}
function toggleOperation(op){
 if(!op)return;
 const id=op.dataset.id,wasOpen=OPEN.has(id),body=op.querySelector(':scope > .body');
 if(!body)return;
 const oldAnim=body.getAnimations()[0],from=body.getBoundingClientRect().height;
 oldAnim?.cancel();
 wasOpen?OPEN.delete(id):OPEN.add(id);
 if(!wasOpen){ensureOpBody(op);op.classList.add('open')} // cria o corpo (se ainda não existe) e libera a altura natural antes de medi-la
 const to=wasOpen?0:body.scrollHeight;
 if(!motionAllowed()||!body.animate||Math.abs(from-to)<1){
  op.classList.toggle('open',!wasOpen);return;
 }
 const token=(+(op.dataset.toggleToken||0))+1;op.dataset.toggleToken=String(token);
 const a=body.animate([{height:from+'px'},{height:to+'px'}],
   {duration:groupMotionDuration(),easing:wasOpen?'cubic-bezier(.45,0,.8,.3)':'cubic-bezier(.2,.8,.25,1)',fill:'both'});
 const finish=()=>{
  if(op.dataset.toggleToken!==String(token))return;
  if(wasOpen)op.classList.remove('open');
  a.cancel();
 };
 a.finished.then(finish,finish);
}
function opsGroupKeys(){return new Set([...document.querySelectorAll('#ops .mh[data-mo]')].map(h=>h.dataset.mo))}
function animateNewGame(id){
 const chip=[...document.querySelectorAll('#games button[data-gm]')].find(b=>b.dataset.gm===id);
 const row=[...document.querySelectorAll('#gl .grow[data-id]')].find(e=>e.dataset.id===id);
 animateJustCreated(chip,0,true);animateJustCreated(row,35,true);
}
