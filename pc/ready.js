/* Controle de Banca · ready.js (v50)
   Modo "Animações sempre prontas" (Personalizar → Animações → Geral).
   Monta ANTES do clique o que o site deixava para a hora: meses/dias recolhidos, corpo das operações
   (quadradinhos, cronômetro, dividir) e as outras abas. O trabalho é feito em pedaços de ~8 ms para não travar.
   Com mais de READY_MAX_OPS operações, grupos recolhidos e corpos das operações continuam sendo montados só ao
   abrir (só as abas são preparadas antes). */
(()=>{
'use strict';
const READY_MAX_OPS=1500,SLICE_MS=8;
let timer=0,queue=[];
const now=()=>performance.now();
const big=()=>(S?.ops?.length||0)>READY_MAX_OPS;
// Monta a fila de uma vez (uma varredura do DOM por rodada, não uma por item).
function fill(){
 const ops=document.getElementById('ops');if(!ops)return;
 if(!big()){
  const wraps=[...ops.querySelectorAll('.mg > .mc2 > .mcw[data-lazy="1"]')];
  if(wraps.length){queue=wraps.map(w=>()=>{if(w.isConnected&&w.dataset.lazy==='1')ensureGroupContent(w.closest('.mg'))});return}
 }
 // Banca grande: o corpo das operações continua sendo montado ao abrir (cada corpo novo reaplica a disposição
 // da aba inteira; com milhares, isso sozinho travava a tela por segundos). Só as abas são preparadas.
 const bodies=big()?[]:[...ops.querySelectorAll('.op > .body[data-lazy="1"]')];
 if(bodies.length){queue=bodies.map(b=>()=>{if(b.isConnected&&b.dataset.lazy==='1')ensureOpBody(b.closest('.op'))});return}
 const tabs=PRERENDER_ORDER.filter(t=>t!==activeTab()&&PAGE_RENDER_REV[t]!==VISUAL_REV);
 queue=tabs.map(t=>()=>{if(PAGE_RENDER_REV[t]===VISUAL_REV||t===activeTab())return;try{renderTab(t)}catch(e){PAGE_RENDER_REV[t]=VISUAL_REV}});
}
/* v53ct: o preparo só roda com o navegador OCIOSO (requestIdleCallback, dentro da sobra de cada quadro) e espera
   terminar qualquer animação de abrir/fechar/aparecer/sumir. Antes rodava em pedaços fixos de 8 ms no meio dessas
   animações (a 180 Hz um quadro tem 5,5 ms), e cada pedaço ainda disparava as decorações da página: dava trancos. */
/* animação de abrir/fechar/entrar/sair = finita e mexe em altura ou opacidade (a barrinha do cronômetro, que se refaz a cada segundo, só mexe em transform e não conta) */
const busy=()=>{try{return document.getAnimations().some(a=>{if(a.playState!=='running'||!a.effect||a instanceof CSSTransition||a.effect.getComputedTiming().iterations===Infinity)return false;const k=a.effect.getKeyframes();return k.some(f=>'height' in f||'opacity' in f)})}catch(_){return false}};
const later=(ms)=>{timer=setTimeout(()=>{timer=0;sched()},ms)};
function sched(){if(timer)return;if(typeof requestIdleCallback==='function')timer=requestIdleCallback(step,{timeout:4000});else timer=setTimeout(step,0)}
function step(dl){
 timer=0;if(!alwaysReady()){queue=[];return}
 if(busy()&&!(dl&&dl.didTimeout)){later(160);return}
 const t0=now(),left=()=>dl&&typeof dl.timeRemaining==='function'&&!dl.didTimeout?dl.timeRemaining()>2:now()-t0<4;
 let n=0;
 for(;;){
  if(!queue.length){fill();if(!queue.length)return}
  if(n&&!left()){sched();return}
  const job=queue.shift();n++;
  try{job()}catch(e){queue=[];return}
  if(!left()){sched();return}
 }
}
function readyWarm(){if(!alwaysReady()||timer)return;sched()}
window.readyWarm=readyWarm;
// Tudo que recria conteúdo "para montar depois" (re-renderizar, importar da sincronização, recolher) dispara de novo.
// Itens que já não existem são pulados pela própria fila; quando ela esvazia, uma nova varredura acha o resto.
let deb=0;
const kick=()=>{if(!alwaysReady())return;clearTimeout(deb);deb=setTimeout(readyWarm,150)};
const ops=document.getElementById('ops');
if(ops)new MutationObserver(kick).observe(ops,{subtree:true,childList:true,attributes:true,attributeFilter:['data-lazy']});
window.addEventListener('banca:save',kick);
if(document.readyState==='complete')readyWarm();else window.addEventListener('load',readyWarm,{once:true});
})();
