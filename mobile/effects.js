/* Controle de Banca · effects.js
   Efeitos: catálogo de efeitos, fundo animado, ponteiro, cliques, confete, cronômetros.
   Os arquivos são carregados em ordem pelo index.html e compartilham o escopo global. */
const EF=k=>!!S?.set&&S.set.anim!=='off'&&!!S.set.fx?.ef?.[k]&&!!S.set.fx.ef[k].on, /* v52: sem erro se o mouse mexer antes dos dados carregarem */EP=(k,p)=>S.set.fx.ef[k][p];
const EFR=[['spot','Luz que segue o mouse','Mouse','pw,sz',{on:1,pw:1,sz:3}],['ring','Anel que segue o mouse','Mouse','pw,sz,sp',{}],['trail','Rastro do mouse','Mouse','pw,sz,sp',{ty:'dot'}],['magnet','Botões atraídos pelo mouse','Mouse','pw',{}],['tilt','Cards inclinando em 3D','Mouse','pw,sz,sp,ty',{ty:'out'}],['cclick','Faíscas ao clicar','Mouse','pw,sz',{}],
['ent','Entrada de novos elementos','Páginas','pw,sz,sp,ty',{on:1,ty:'rise',dir:'left'}],['exit','Exclusão de elementos','Páginas','pw,sz,sp,ty',{on:1,ty:'implode',dir:'left',particles:'spark',pSpeed:5,pSize:5,pRange:5}],['calpop','Dias do calendário surgindo','Páginas','pw',{on:1}],
['tiles','Quadradinhos surgem ao abrir a operação','Operações','pw,sp',{on:1}],['pulse','Ponto pulsando (operação ao vivo)','Operações','sz,sp',{on:1}],['bar','Barras de progresso mais vivas','Operações','pw',{on:1}],
['shim','Luz percorrendo as barras de progresso','Operações','pw,sz,sp',{on:1}],
['conf','Confete ao bater o Stop Win','Eventos','pw,sz,sp',{on:1,ty:'rect'}],['shake','Tremor ao bater o Stop Loss','Eventos','pw,sp',{on:1}],
['hov','Cards sobem ao passar o mouse','Cards','pw,sz,sp',{on:1}],['float','Cards flutuando','Cards','pw,sz,sp',{on:1}],['breath','Cards respirando (brilho)','Cards','pw,sz,sp',{}],['bpulse','Borda pulsando nos painéis','Cards','pw,sp',{}],
['neon','Números com neon','Números','pw,sz',{}],['cnt','Números contando','Números','sp',{on:1}],['flash','Destaque quando o número muda','Números','pw,sp',{on:1}],
['rip','Onda ao clicar nos botões','Botões','pw,sz,sp',{on:1}],['press','Botões afundando ao clicar','Botões','pw',{on:1}],

// Efeitos extras: cada um possui força, tamanho e velocidade independentes.
['cursorDot','Ponto luminoso no ponteiro','Mouse extra','pw,sz,sp',{}],
['cursorOrbit','Satélites ao redor do cursor','Mouse extra','pw,sz,sp',{}],
['cursorCross','Mira discreta no ponteiro','Mouse extra','pw,sz,sp',{}],
['cursorPulse','Pulso luminoso do ponteiro','Mouse extra','pw,sz,sp',{}],
['cursorDust','Poeira suave ao movimentar','Mouse extra','pw,sz,sp',{}],
['cursorGrid','Grade iluminada perto do mouse','Mouse extra','pw,sz,sp',{}],
['cursorBeam','Reflexo local nos cards','Mouse extra','pw,sz,sp',{}],
['clickRings','Anéis de luz ao clicar','Cliques','pw,sz,sp',{}],
['clickCard','Pulso ao clicar em card','Cliques','pw,sz,sp',{}],
['btnGrow','Anel de luz no botão (hover)','Botões extra','pw,sz,sp',{}],
['btnWiggle','Botão balança no hover','Botões extra','pw,sz,sp',{}],
['btnZoom','Botão cresce no hover','Botões extra','pw',{on:1}],
['btnBorder','Borda animada em botões','Botões extra','pw,sz,sp',{}],
['btnShadow','Sombra expansiva do botão','Botões extra','pw,sz,sp',{}],
['cardZoom','Contorno luminoso nos cards (hover)','Cards extra','pw,sz,sp',{}],
['cardEdge','Borda cintilante nos cards','Cards extra','pw,sz,sp',{}],
['boxFloat','Painéis flutuantes','Painéis','pw,sz,sp',{}],
['boxHoverGlow','Iluminação nos painéis','Painéis','pw,sz,sp',{}],
['tabGlow','Luz na aba ativa','Menu extra','pw,sz,sp',{}],
['tabUnderline','Linha animada nas abas','Menu extra','pw,sz,sp',{}],
['tabNudge','Deslize dos itens do menu','Menu extra','pw,sz,sp',{}],
['tabSpin','Giro dos ícones do menu','Menu extra','pw,sz,sp',{}],
['numberHover','Números brilham no hover','Números extra','pw,sz,sp',{}],
['numberGlow','Números brilham lentamente','Números extra','pw,sz,sp',{}],
['flowHover','Realce de lançamentos ao passar','Fluxo de caixa','pw,sz,sp',{}],

// Novos efeitos EXCLUSIVOS para os indicadores de resumo.
['sumScale','Contorno de destaque ao passar o mouse','Indicadores de resumo','pw,sz,sp',{}],
['sumBorder','Borda superior pulsante','Indicadores de resumo','pw,sz,sp',{}],
['sumHalo','Aura suave periódica','Indicadores de resumo','pw,sz,sp',{}],
['sumTint','Cor de fundo respirando','Indicadores de resumo','pw,sz,sp',{}],
['sumValue','Valores flutuando suavemente','Indicadores de resumo','pw,sz,sp',{}],
['sumTilt','Inclinação 3D que segue o mouse','Indicadores de resumo','pw,sz,sp,ty',{ty:'in'}],

['sidei','Ícones do menu animados','Menu','pw,sp',{on:1}],['h1','Título com cores correndo','Títulos','sp',{}],['phic','Ícone do título flutuando','Títulos','pw,sp',{}],['drift','Fundo em movimento lento','Fundo','sp',{}],['chart','Animação dos gráficos','Gráficos','sp',{on:1}]];
const EF0=()=>Object.fromEntries(EFR.map(e=>[e[0],{on:0,pw:5,sz:5,sp:5,...e[4]}]));
const fxCfg=()=>({on:S.set.fx.on&&S.set.anim!=='off',type:S.set.fx.type,pw:S.set.fx.pw,sp:S.set.fx.sp,sz:S.set.fx.sz}),fxCols=()=>S.set.fx.cols;
Chart.motion={on:()=>EF('chart'),speed:()=>EP('chart','sp')};
const CHA=()=>false; // Desenho instantâneo; sem filas de animação ou atraso visual.
const FX_CLOCK_ORIGIN=performance.now();
function syncFloatClocks(section){
 if(!section)return;
 // v51: no modo "Animações sempre prontas" as animações da aba escondida ficam PAUSADAS no lugar e continuam de
 // onde pararam; ressincronizar aqui trocava 5 variáveis HERDADAS na aba inteira a cada troca, o que obrigava o
 // navegador a recalcular o visual de todos os elementos dela no clique (5–9 ms). Só sincroniza na 1ª vez.
 if(document.documentElement.dataset.alwaysReady==='1'&&section.style.getPropertyValue('--sync-card'))return;
 const now=performance.now()-FX_CLOCK_ORIGIN;
 const durationCard=25000/Math.max(1,EP('float','sp'));
 const durationBox=27000/Math.max(1,EP('boxFloat','sp'));
 // Delay negativo é calculado ANTES de mostrar a aba. Nada inicia atrasado.
 section.style.setProperty('--sync-card',`${-((now+1700)%durationCard)}ms`);
 section.style.setProperty('--sync-panel',`${-((now+2200)%durationBox)}ms`);
 section.style.setProperty('--sync-btn',`${-((now+1400)%(32000/Math.max(1,(S.set.fx.ef.btnFloat?.sp||5)/* v53da: efeito removido */)))}ms`);
 section.style.setProperty('--sync-sweep',`${-((now+3500)%7000)}ms`);
 section.style.setProperty('--sync-title',`${-((now+700)%4500)}ms`);
 // O deslocamento de fase herda do contêiner: não atualizar centenas de filhos a cada entrada.
}
/*ENG*/
const FX={x:null,w:0,h:0,ps:[],cf:[],tr:[],raf:0,l:0,t:0,lastDraw:0,seedType:null};
const AUR_SPRITES=new Map();
function aurSprite(color){
 if(AUR_SPRITES.has(color))return AUR_SPRITES.get(color);
 const c=document.createElement('canvas');c.width=c.height=240;
 const z=c.getContext('2d'),g=z.createRadialGradient(120,120,0,120,120,120);
 g.addColorStop(0,color);g.addColorStop(1,'transparent');z.fillStyle=g;z.fillRect(0,0,240,240);
 if(AUR_SPRITES.size>12)AUR_SPRITES.clear();AUR_SPRITES.set(color,c);return c;
}

function perfCanvasSize(){
 if(FX.wk){const mode=S?.set?.perf||'smooth',d=Math.min(mode==='max'?1.5:mode==='save'?.8:1,devicePixelRatio||1);
  FX.w=Math.max(1,innerWidth);FX.h=Math.max(1,innerHeight);FX.wk.postMessage({w:FX.w,h:FX.h,d});fxBackSize(d);return}
 if(!FX.c||!FX.x)return;
 const mode=S?.set?.perf||'smooth',d=Math.min(mode==='max'?1.5:mode==='save'?.8:1,devicePixelRatio||1);
 const oldW=FX.w,oldH=FX.h,newW=Math.max(1,innerWidth),newH=Math.max(1,innerHeight);
 const canvasW=Math.round(newW*d),canvasH=Math.round(newH*d);
 const dimensionsChanged=FX.c.width!==canvasW||FX.c.height!==canvasH;
 FX.w=newW;FX.h=newH;
 if(oldW>0&&oldH>0&&(oldW!==newW||oldH!==newH)){
  // Mudanças da barra do navegador/rotação NÃO sorteiam partículas novamente.
  const sx=newW/oldW,sy=newH/oldH;
  FX.ps.forEach(p=>{p.x*=sx;p.y*=sy});
 }
 if(dimensionsChanged){if(FX.c.width!==canvasW)FX.c.width=canvasW;if(FX.c.height!==canvasH)FX.c.height=canvasH}
 FX.x.setTransform(d,0,0,d,0,0);
 if(!FX.ps.length)fxSeed(true);
}
function fxInit(){
 PFX.init();
 const c=FX.c=document.getElementById('fx');
 // v53dj: fundo animado num worker (fora da página); se o navegador não suportar, desenha aqui como antes.
 if(!fxWorkerStart(c))
 // A superfície sincronizada evita tearing/piscadas durante movimentos rápidos.
 FX.x=c.getContext('2d',{alpha:true});
 let rsTimer=0;addEventListener('resize',()=>{clearTimeout(rsTimer);rsTimer=setTimeout(perfCanvasSize,90)},{passive:true});
 perfCanvasSize();
}
function perfSync(){const e=document.getElementById('perfFps');if(e)e.hidden=!S?.set?.fps;}

let PERF_FPS_RAF=0,PERF_FPS_LAST=0,PERF_FPS_COUNT=0,PERF_FPS_SAMPLE=0;
function samplePerfFps(t){PERF_FPS_RAF=0;
 if(!S?.set?.fps||document.hidden){PERF_FPS_LAST=0;PERF_FPS_COUNT=0;return}
 if(!PERF_FPS_LAST)PERF_FPS_LAST=t;
 PERF_FPS_COUNT++;
 if(t-PERF_FPS_LAST>=1000){const rate=Math.round(PERF_FPS_COUNT*1000/(t-PERF_FPS_LAST));const el=$('#perfFps');if(el)el.textContent=rate+' FPS';PERF_FPS_LAST=t;PERF_FPS_COUNT=0}
 PERF_FPS_RAF=requestAnimationFrame(samplePerfFps);
}
const _perfSync=perfSync;
perfSync=function(){_perfSync();if(S?.set?.fps&&!PERF_FPS_RAF&&!document.hidden){PERF_FPS_RAF=requestAnimationFrame(samplePerfFps)}else if(!S?.set?.fps&&PERF_FPS_RAF){cancelAnimationFrame(PERF_FPS_RAF);PERF_FPS_RAF=0}};
addEventListener('visibilitychange',()=>{if(!document.hidden)perfSync()});
function fxSeed(force=false){
 const rand=Math.random,f=fxCfg();
 const n=Math.min(f.type==='warp'?170:50,Math.round(f.pw*(FX.w<700?2:4)*(f.type==='star'||f.type==='rain'?1.3:f.type==='warp'?3.4:1)));
 const make=()=>({x:rand()*FX.w,y:rand()*FX.h,r:rand()*2.5+1.5,v:rand()*.6+.4,p:rand()*6.283,c:Math.floor(rand()*3),d:Math.floor(rand()*10),digitTime:rand()*2});
 if(force||FX.seedType!==f.type){FX.ps=Array.from({length:n},make);FX.seedType=f.type;return}
 // Ajustar a densidade sem teletransportar as bolinhas que já estão na tela.
 while(FX.ps.length<n)FX.ps.push(make());
 if(FX.ps.length>n)FX.ps.length=n;
}
function fxKick(){if(FX.wk){fxWRun();fxBackKick();return}if(document.hidden||DLG_OPEN)return;if(!FX.raf){FX.l=performance.now();FX.raf=requestAnimationFrame(fxLoop)}}
document.addEventListener('visibilitychange',()=>{if(FX.wk){fxWRun();return}if(document.hidden){if(FX.raf)cancelAnimationFrame(FX.raf);FX.raf=0}else{FX.l=performance.now();if(fxCfg().on||PFX.backCount())fxKick()}});
/* ---------- v53dj: fundo animado no worker ----------
   O canvas #fx é entregue ao worker (particles.js carregado como worker) com transferControlToOffscreen: o worker desenha e
   entrega o quadro direto ao compositor, sem passar pela página. As partículas da "camada de trás" (rastro/poeira do mouse)
   nascem na página e são enviadas ao worker, que as desenha no mesmo canvas do fundo (v53dk). */
function fxWorkerStart(c){
 try{
  if(!c||typeof c.transferControlToOffscreen!=='function'||typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return false;
  if(location.protocol==='file:')return false;
  try{if(localStorage.getItem('banca-fx-pagina')==='1')return false}catch(_){}
  const src=(document.querySelector('script[src*="particles.js"]')||{}).src||'particles.js';
  const w=new Worker(src);
  const off=c.transferControlToOffscreen();
  w.postMessage({cv:off},[off]);
  FX.wk=w;FX.wrun=false;FX.wcfg='';
  w.addEventListener('error',fxWorkerFail);
  if(PFX.setSink)PFX.setSink(fxWBack);
  return true;
 }catch(e){FX.wk=null;return false}
}
function fxWorkerFail(){
 // worker não abriu (arquivo bloqueado, navegador antigo...): troca o canvas por um novo e volta a desenhar na página
 if(!FX.wk)return;
 try{FX.wk.terminate()}catch(_){}
 FX.wk=null;if(PFX.setSink)PFX.setSink(null);
 const n=FX.c.cloneNode(false);FX.c.replaceWith(n);FX.c=n;FX.x=n.getContext('2d',{alpha:true});FX.ps=[];FX.seedType=null;
 perfCanvasSize();FX._key=null;fxStart();
}
function fxWCfg(){if(!FX.wk)return;const m={f:fxCfg(),cols:(fxCols()||[]).slice(0,3),mode:S?.set?.perf||'smooth'};const k=JSON.stringify(m);if(k!==FX.wcfg){FX.wcfg=k;FX.wk.postMessage(m)}}
// v53dk: o worker fica "ligado" sempre que a página aparece; ele mesmo para quando não há fundo nem partícula.
function fxWRun(){if(!FX.wk)return;const want=!document.hidden&&!DLG_OPEN;if(want!==FX.wrun){FX.wrun=want;FX.wk.postMessage({run:want,clear:!fxCfg().on})}}
/* v53dk: rastro/poeira do mouse (camada de trás) desenhados no worker, junto com o fundo, no MESMO canvas.
   A v53dj usava um 2º canvas de tela cheia (#fxB53) desenhado pela página a cada quadro enquanto o mouse andava:
   mais uma camada de tela inteira para a placa de vídeo e trabalho na página bem na hora do hover. */
const FXW_SPR=new WeakMap();let FXW_SID=0;
function fxWBack(list){
 const w=FX.wk;if(!w)return;
 if(!list){w.postMessage({bclear:1});return}
 if(!FX.wrun)return;
 const spr=[],tr=[],out=[];
 for(const p of list){
  let id=FXW_SPR.get(p.img);
  if(id===undefined){
   try{const oc=new OffscreenCanvas(p.img.width,p.img.height);oc.getContext('2d').drawImage(p.img,0,0);const bm=oc.transferToImageBitmap();id=++FXW_SID;FXW_SPR.set(p.img,id);spr.push([id,bm]);tr.push(bm)}catch(_){continue}
  }
  out.push({x:p.x,y:p.y,vx:p.vx,vy:p.vy,g:p.g,drag:p.drag,t:0,life:p.life,fin:p.fin,a:p.a,size:p.size,rot:p.rot,vr:p.vr,shape:p.shape,add:p.add,bloom:p.bloom,shrink:p.shrink,si:id});
 }
 if(out.length)w.postMessage(spr.length?{spr,bp:out}:{bp:out},tr);
}
function fxBackSize(){}
function fxBackKick(){}
function fxStart(){
 if(FX.wk){fxWCfg();fxWRun();fxBackKick();return}
 if(!FX.x)return;
 const cfg=fxCfg();
 if(!cfg.on){
  if(PFX.backCount()){fxKick();return}
  if(FX.raf)cancelAnimationFrame(FX.raf);
  FX.raf=0;FX.lastDraw=0;FX.x.clearRect(0,0,FX.w,FX.h);return;
 }
 // Alterações de cor, tamanho, força e velocidade nunca reiniciam o relógio.
 fxSeed(FX.seedType!==cfg.type);
 fxKick();
}
/* Partículas (rastro, cliques, confete, exclusão): ver particles.js. */
function fxLoop(now){const f=fxCfg();if(!f.on&&!PFX.backCount()){FX.raf=0;FX.x.clearRect(0,0,FX.w,FX.h);return}
if(document.hidden||DLG_OPEN){FX.l=now;FX.raf=0;return}
 // Em Fluidez e Qualidade máxima, renderizar em TODOS os quadros do monitor;
 // limitar a 100 FPS causava cadência irregular (ex.: 144 Hz -> 72 FPS).
 const mode=S?.set?.perf||'smooth';
 if(mode==='save'&&!PFX.backCount()&&now-FX.lastDraw<1000/45-1){FX.raf=requestAnimationFrame(fxLoop);return}
 /* v53h: o fundo de partículas se move devagar; redesenhá-lo a ~30 quadros por segundo não muda o que se vê e
    tira do navegador metade do trabalho de atualizar uma tela cheia a cada quadro (o resto da página segue no ritmo do monitor).
    Em "Qualidade máxima" e durante explosões de partículas continua em todos os quadros. */
 FX.lastDraw=now;
 // Após uma pausa, limitar o deslocamento de um único quadro impede saltos.
 const dt=Math.min(.04,Math.max(0,(now-FX.l)/1000));FX.l=now;const x=FX.x;
 FX53_DRAW(x,FX,f,fxCols(),dt,aurSprite);
PFX.drawBack(x,dt);
x.globalAlpha=1;FX.raf=requestAnimationFrame(fxLoop)}
/*ENDENG*/
function applyFx(){efLookApply();const f=S.set.fx,r=document.documentElement,st=r.style;if(!EF('tilt')&&!EF('sumTilt'))clearTilt();st.setProperty('--fxg',f.glow);EFR.forEach(([k])=>['pw','sz','sp'].forEach(p=>st.setProperty(`--${k}-${p}`,f.ef[k][p])));r.dataset.ef=EFR.filter(e=>EF(e[0])).map(e=>e[0]==='btnWiggle'?'btnWiggleJ':e[0]).join(' ');   /* v53bh: o balanço dos botões é feito por JS (ver khSet); as regras de CSS antigas trocavam a animação no hover e REINICIAVAM a flutuação */if(!['fade','blur','slide','rise','curtain','none'].includes(S.set.tr))S.set.tr='fade';r.dataset.tr=S.set.tr;r.dataset.lay=S.set.lay;r.dataset.sideSkin=S.set.sideSkin||'soft';applySiteView(r);
const key=JSON.stringify([f.on,f.type,f.pw,f.sp,f.sz,S.set.anim]);
if(FX._key!==key){FX._key=key;fxStart()}else if(FX.wk)fxWCfg();
}
const PL={pw:'Força',sz:'Profundidade / tamanho',sp:'Velocidade',pSpeed:'Velocidade das partículas',pSize:'Tamanho das partículas',pRange:'Alcance das partículas'},TY={ent:[['rise','Subida suave'],['fade','Aparecimento gradual'],['left','Deslizar da esquerda'],['right','Deslizar da direita'],['zoom','Zoom elástico'],['flip','Giro 3D suave'],['cube','Cubo 3D'],['door','Porta 3D'],['fold','Dobrar 3D'],['portal','Portal 3D'],['spiral','Espiral 3D'],['flip3d','Virada completa 3D'],['pop3d','Salto elástico 3D'],['slide3d','Projeção 3D direcional']],exit:[['implode','Implosão 3D'],['dust','Dissolver em partículas'],['shrink','Encolher'],['fold','Dobrar 3D'],['slide','Deslizar'],['vortex','Vórtice 3D'],['fade','Desaparecimento suave']],trail:[['dot','Pontos'],['star','Estrelas'],['spark','Faíscas']],conf:[['rect','Confete'],['circle','Bolinhas'],['coin','Moedas 🪙']],tilt:[['out','Projetar para fora'],['in','Virar para dentro']],sumTilt:[['in','Virar para dentro'],['out','Projetar para fora']]};
/* v25 — Aparência dos demais efeitos (como no rastro do mouse): cor própria, e para os efeitos que
   seguem o ponteiro/clique também formato e bloom. Vazio = cor automática do tema. */
const EF_COLOR=new Set(['boxHoverGlow','bpulse','breath','btnBorder','btnShadow','cardEdge','clickRings','cursorBeam','cursorCross','cursorDot','cursorGrid','cursorOrbit','cursorPulse','flowHover','h1','neon','numberHover','ring','shim','spot','tabGlow','tabUnderline','btnGrow','cardZoom','sumScale']);
const EF_SHAPE=new Set(['ring','cursorDot','cursorPulse','cursorOrbit','clickRings']);
const EF_SHAPES=[['circle','Círculo'],['soft','Quadrado arredondado'],['square','Quadrado'],['diamond','Losango']];
const EF_SHAPE_CSS={circle:['50%','0deg'],soft:['30%','0deg'],square:['3px','0deg'],diamond:['3px','45deg']};
function efLookControls(k){
 if(PFX.KEYS[k]||!EF_COLOR.has(k))return '';
 const x=S.set.fx.ef[k]||{};
 return `<div class="pfx-row"><label>Cor <select data-ep="${k}:ecol"><option value=""${!x.ecol?' selected':''}>Automática (do tema)</option><option value="custom"${x.ecol==='custom'?' selected':''}>Personalizada</option></select></label>
 <label>Cor personalizada <input type="color" data-ep="${k}:ccol" value="${esc(x.ccol||'#7fd8ff')}"></label>
 ${EF_SHAPE.has(k)?`<label>Formato <select data-ep="${k}:shape">${EF_SHAPES.map(([v,t])=>`<option value="${v}"${(x.shape||'circle')===v?' selected':''}>${t}</option>`).join('')}</select></label>
 <label>Bloom (brilho) <input type="range" min="0" max="10" data-ep="${k}:bloom" value="${+x.bloom||0}"> <b>${+x.bloom||0}</b></label>`:''}
 ${k==='clickRings'?`<button type="button" class="pfx-test" data-ef-test="clickRings">▶ Testar</button>`:''}</div>`;
}
function efLookApply(){
 const st=document.documentElement.style;
 for(const k of EF_COLOR){const x=S.set.fx.ef[k]||{};
  if(x.ecol==='custom'&&/^#[0-9a-f]{6}$/i.test(x.ccol||''))st.setProperty(`--${k}-col`,x.ccol);else st.removeProperty(`--${k}-col`);
  if(EF_SHAPE.has(k)){const [rad,rot]=EF_SHAPE_CSS[x.shape]||EF_SHAPE_CSS.circle;st.setProperty(`--${k}-rad`,rad);st.setProperty(`--${k}-rot`,rot);st.setProperty(`--${k}-bloom`,String(Math.max(0,Math.min(10,+x.bloom||0))))}
 }
}
/* Controles de aparência das partículas (formato, cores, bloom, mistura e camada). */
function pfxOptions(list,cur){return list.map(([v,t])=>`<option value="${v}"${cur===v?' selected':''}>${t}</option>`).join('')}
function pfxControls(k){
 if(!PFX.KEYS[k])return '';
 const o=PFX.cfg(k),cm=PFX.CMODES.filter(([v])=>v!=='element');
 return `<div class="pfx-row"><label>Formato <select data-ep="${k}:shape">${pfxOptions(PFX.SHAPES,o.shape)}</select></label>
 <label>Cores <select data-ep="${k}:cmode">${pfxOptions(cm,o.cmode)}</select></label>
 <label>Cor personalizada <input type="color" data-ep="${k}:col" value="${esc(o.col||'#ffffff')}"></label>
 <label>Bloom (brilho) <input type="range" min="0" max="10" data-ep="${k}:bloom" value="${+o.bloom||0}"> <b>${+o.bloom||0}</b></label>
 <label>Mistura <select data-ep="${k}:blend">${pfxOptions(PFX.BLENDS,o.blend)}</select></label>
 ${o.layer!==undefined&&(k==='trail'||k==='cursorDust')?`<label>Camada <select data-ep="${k}:layer">${pfxOptions([['back','Atrás do conteúdo'],['front','Na frente do conteúdo']],o.layer)}</select></label><label>Duração <input type="range" min="1" max="10" data-ep="${k}:life" value="${+o.life||5}"> <b>${+o.life||5}</b></label>`:''}
 <button type="button" class="pfx-test" data-pfx-test="${k}">▶ Testar</button></div>`;
}
/* Manter os painéis abertos mesmo quando outras preferências mudam.
   Reconstruir o HTML aqui destruía o estado nativo dos <details>, a abertura
   do botão ⚙ e o controle em uso (inclusive após eventos de outra aba). */
function efList(){
 const host=$('#efl');
 if(!host)return;
 const group=x=>({'Mouse extra':'Mouse','Cliques':'Mouse','Botões extra':'Botões','Cards extra':'Cards','Menu extra':'Menu','Números extra':'Números'}[x]||x);
 const gs=[...new Set(EFR.map(e=>group(e[2])))];
 const originalGroups=new Set([...host.querySelectorAll('.fx-group[open]')].map(e=>e.dataset.fxGroup));
 const originalPanels=new Set([...host.querySelectorAll('.efp:not([hidden])')].map(e=>e.dataset.effect));
 const intact=host.querySelectorAll('input[data-e]').length===EFR.length && host.querySelectorAll('.fx-group').length===gs.length;
 if(!intact){
  host.innerHTML=gs.map(g=>`<details class="fx-group" data-fx-group="${g}"><summary>${g} · ${EFR.filter(e=>group(e[2])===g).length} efeitos</summary>`+EFR.filter(e=>group(e[2])===g).map(([k,n,,ps])=>{
   const x=S.set.fx.ef[k],types=ps.includes('ty')&&TY[k];
   const inner=(k==='ent'||k==='exit')?`<p class="mut efp-note">${k==='ent'?'A entrada':'A exclusão'} tem um painel completo (estilo, direção, força, velocidade${k==='exit'?', formato, cor e bloom das partículas':''}) com prévia.</p><button type="button" data-goto-motion>Abrir Animações →</button>`
    :(['pw','sz','sp'].filter(q=>ps.split(',').includes(q)).map(q=>`<label>${PL[q]} <input type="range" min="1" max="10" data-ep="${k}:${q}" value="${x[q]}"> <b>${x[q]}</b></label>`).join('')+(types?`<label>Estilo <select data-ep="${k}:ty">${TY[k].map(([v,t])=>`<option value="${v}"${x.ty===v?' selected':''}>${t}</option>`).join('')}</select></label>`:'')+pfxControls(k)+efLookControls(k));
   return `<div class="efr"><label class="chk"><input type="checkbox" data-e="${k}"${x.on?' checked':''}> ${n}</label><button type="button" class="x" data-efx aria-controls="fxPanel-${k}" aria-expanded="false" title="Ajustar força, tamanho, velocidade${PFX.KEYS[k]?', formato, cor e bloom':''}">⚙</button></div><div class="efp${PFX.KEYS[k]||EF_COLOR.has(k)?' efp-pfx':''}" id="fxPanel-${k}" data-effect="${k}" hidden>${inner}</div>`}).join('')+'</details>').join('');
  host.querySelectorAll('.fx-group').forEach(el=>{el.open=originalGroups.has(el.dataset.fxGroup)});
  host.querySelectorAll('.efp').forEach(el=>{el.hidden=!originalPanels.has(el.dataset.effect)});
 }
 // Atualizar apenas os valores. Não remover elementos nem perder foco,
 // scroll, sliders em arraste ou expansão de grupos e subpainéis.
 EFR.forEach(([k])=>{
  const x=S.set.fx.ef[k],checkbox=host.querySelector(`[data-e="${k}"]`);
  if(checkbox)checkbox.checked=!!x.on;
  const eff=PFX.KEYS[k]?PFX.cfg(k):x;
  for(const q of ['pw','sz','sp','ty','pSpeed','pSize','pRange','shape','cmode','col','bloom','blend','layer','life','grav','ecol','ccol']){
   const control=host.querySelector(`[data-ep="${k}:${q}"]`);
   if(!control)continue;
   if(document.activeElement!==control&&eff[q]!==undefined)control.value=eff[q];
   if(control.type==='range'&&control.nextElementSibling)control.nextElementSibling.textContent=control.value;
  }
 });
 host.querySelectorAll('[data-efx]').forEach(b=>{
  b.setAttribute('aria-expanded',String(!b.parentElement.nextElementSibling.hidden));
 });
 host.querySelectorAll('.fx-group').forEach(g=>{const rows=[...g.querySelectorAll('input[data-e]')],on=rows.filter(i=>i.checked).length,sm=g.querySelector('summary');if(sm)sm.textContent=`${g.dataset.fxGroup} · ${on} de ${rows.length} ativos`});
}

/* Valores são renderizados diretamente. Não redefinir innerHTML: animações de contagem
   alteravam o texto enquanto o cálculo já tinha sido atualizado, causando números incorretos
   e reinicialização aparente dos cards. */
let MX=0,MY=0,PQ=0,LB=null,LT=0,LT2=0,FRAME_CARD=null,FRAME_BUTTON=null;
const ring=document.createElement('div');ring.id='ring';document.body.append(ring);let pointerReady=false;
/* A rotação individual de CSS não disputa o transform usado pelos outros efeitos.
   O mesmo cartão segue o cursor, e a volta ao centro é feita pela transição de rotate. */
let TILT_ACTIVE=null,TILT_RECT=null;
const REDUCED_MOTION=matchMedia('(prefers-reduced-motion: reduce)');
const SUMMARY_CARD_SELECTOR='#opSum > .card,#kpi .card,#perf .card,#cstat > .card,#fcards .card,#gcards > .card,#insc .card,#riskCards .card,#gdisc > .card';
const TILT_KEEP=new Set();
function tiltFlat(card){TILT_KEEP.delete(card);if(card&&!card.classList.contains('tilt-active')&&/(^|\s)0deg$/.test(card.style.rotate))card.style.removeProperty('rotate')}
function tiltFlatAll(){[...TILT_KEEP].forEach(tiltFlat)}
addEventListener('scroll',()=>{if(TILT_KEEP.size){clearTimeout(tiltFlatAll.t);tiltFlatAll.t=setTimeout(tiltFlatAll,120)}},{passive:true,capture:true});
document.addEventListener('click',e=>{if(TILT_KEEP.size&&e.target.closest?.('#tabs,#side'))setTimeout(tiltFlatAll,50)},true);
function clearTilt(card=TILT_ACTIVE){
 if(!card)return;
 if(card.style.rotate!=='0 1 0 0deg')card.style.rotate='0 1 0 0deg';
 card.classList.remove('tilt-active');
 /* v53h: depois que o cartão volta ao centro, tira a rotação 3D parada; com ela o navegador mantinha cada cartão
    (e tudo que vinha depois na página) em camadas separadas, o que pesava a rolagem */
 /* v53bd: NÃO achata mais 900ms depois de voltar — essa troca (camada 3D → normal) redesenhava o texto e dava o
    "volta, cresce de leve e volta". Agora o cartão só é achatado quando ninguém está olhando para ele: ao rolar a
    página, ao trocar de aba ou quando já há muitos cartões guardados (os mais antigos primeiro). */
 TILT_KEEP.delete(card);TILT_KEEP.add(card);if(TILT_KEEP.size>14){const old=TILT_KEEP.values().next().value;tiltFlat(old)}
 if(TILT_ACTIVE===card){TILT_ACTIVE=null;TILT_RECT=null}
}
/* v53be: enquanto o ponteiro estiver dentro do retângulo ORIGINAL (reto) do cartão, ele continua "em cima" dele.
   Antes, perto dos cantos, a própria inclinação afastava a borda do ponteiro: o cartão perdia o hover, voltava
   reto, ganhava de novo… e o ícone/texto ficavam subindo e descendo sem parar. */
function tiltInside(x,y){const p=TILT_RECT;if(!TILT_ACTIVE||!p||!TILT_ACTIVE.isConnected)return false;const cx=p.cx+p.scrollX-window.scrollX,cy=p.cy+p.scrollY-window.scrollY;return Math.abs(x-cx)<=p.halfW-1&&Math.abs(y-cy)<=p.halfH-1}
let TILT_T0=0,TILT_RAF=0;
function update3DTilt(card,x,y){
 const cfg=card?.matches?.(SUMMARY_CARD_SELECTOR)&&EF('sumTilt')?'sumTilt':EF('tilt')?'tilt':null;
 if(!cfg || document.documentElement.dataset.layoutEdit==='1' || REDUCED_MOTION.matches){clearTilt();return}
 if(!card?.isConnected){clearTilt();return}
 if(TILT_ACTIVE&&TILT_ACTIVE!==card)clearTilt(TILT_ACTIVE);
 // As coordenadas são fixadas na primeira entrada: o retângulo visual muda
 // de largura ao inclinar, o que causava mais giro de um lado do que do outro.
 if(TILT_ACTIVE!==card||!TILT_RECT){
  // Mede o centro SEM a rotação anterior, inclusive quando o usuário
  // atravessa rapidamente vários cartões ou alterna o layout.
  // Restaurar os estilos antes do próximo frame evita qualquer 'pulo'.
  const prevRotate=card.style.getPropertyValue('rotate'),prevRotatePri=card.style.getPropertyPriority('rotate');
  const prevTrans=card.style.getPropertyValue('transition'),prevTransPri=card.style.getPropertyPriority('transition');
  card.style.setProperty('transition','none','important');
  card.style.setProperty('rotate','none','important');
  const rect=card.getBoundingClientRect();
  if(prevRotate)card.style.setProperty('rotate',prevRotate,prevRotatePri);else card.style.removeProperty('rotate');
  if(prevTrans)card.style.setProperty('transition',prevTrans,prevTransPri);else card.style.removeProperty('transition');
  if(!rect.width||!rect.height)return;
  const parent=card.closest('.cg53c,.cards');
  if(parent){
   // O ponto de fuga é o centro do próprio cartão, não o da lista inteira.
   const pr=parent.getBoundingClientRect();
   parent.style.setProperty('--tilt-origin-x',(rect.left+rect.width/2-pr.left)+'px');
   parent.style.setProperty('--tilt-origin-y',(rect.top+rect.height/2-pr.top)+'px');
  }
  if(TILT_ACTIVE!==card)TILT_T0=performance.now();
  TILT_RECT={cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,
   halfW:Math.max(1,card.offsetWidth/2),halfH:Math.max(1,card.offsetHeight/2),
   scrollX:window.scrollX,scrollY:window.scrollY};
 }
 const p=TILT_RECT;
 const dx=Math.max(-1,Math.min(1,(x-(p.cx+p.scrollX-window.scrollX))/p.halfW));
 const dy=Math.max(-1,Math.min(1,(y-(p.cy+p.scrollY-window.scrollY))/p.halfH));
 const inside=(EP(cfg,'ty')||'out')==='in';
 const power=(1.5+EP(cfg,'pw')*1.9);
 // Mesmo módulo angular para bordas simétricas (+X/-X e +Y/-Y).
 /* v53bo: em cartões largos e baixos a inclinação para cima/baixo deformava o número (só a metade de cima crescia).
    Agora o giro vertical é proporcional à altura do cartão (bem menor nos baixos) e o ângulo total é limitado. */
 const rx=(inside?1:-1)*dy*power*Math.min(1,.25+p.halfH/p.halfW*.6)*.55;
 const ry=(inside?-1:1)*dx*power;
 /* v53cc: entrada suave — ao entrar (até pela borda) o giro cresce de 0 até o ângulo do ponteiro em ~0,65 s (curva suave nas duas pontas), em vez de virar de uma vez */
 const tk=Math.min(1,(performance.now()-TILT_T0)/110),te=1-(1-tk)*(1-tk)*(1-tk); /* v53ch: sem atraso — vira na hora (rampa de 0,11 s só para não dar tranco) */
 if(tk<1&&!TILT_RAF)TILT_RAF=requestAnimationFrame(()=>{TILT_RAF=0;if(TILT_ACTIVE===card&&tiltInside(MX,MY))update3DTilt(card,MX,MY)});
 const length=Math.hypot(rx,ry),angle=Math.min(12,length)*te;
 const rotation=angle<.06?'0 1 0 0deg':`${(rx/length).toFixed(4)} ${(ry/length).toFixed(4)} 0 ${angle.toFixed(2)}deg`;
 if(card.style.rotate!==rotation)card.style.rotate=rotation;
 card.classList.add('tilt-active');TILT_ACTIVE=card;
}
function resetPointerLayer(){clearTilt();khSet(null);FRAME_CARD=null;FRAME_BUTTON=null;pointerReady=false;document.documentElement.dataset.pointerReady='0';const s=$('#spot'),c=$('#cursorUI');if(s)s.style.transform='translate3d(-2000px,-2000px,0) translate(-50%,-50%)';if(c)c.style.transform='translate3d(-2000px,-2000px,0)';ring.style.transform='translate3d(-2000px,-2000px,0)';document.getElementById('cursorGridLayer')?.style.setProperty('--mx','-2000px');document.getElementById('cursorGridLayer')?.style.setProperty('--my','-2000px')}
window.addEventListener('blur',resetPointerLayer);
document.addEventListener('mouseleave',resetPointerLayer);
/* v30 — Hover ESTÁVEL nos botões (classe .k-hov).
   Antes o :hover do navegador piscava: o botão flutua (translate) e balança (rotate), então a borda dele
   saía de baixo do ponteiro, o hover caía, a animação reiniciava e voltava — dava "trancos" ao passar o
   mouse. Agora o botão fica "em hover" enquanto o ponteiro estiver dentro do retângulo medido NA ENTRADA
   (com 4 px de folga), e a flutuação pausa nesse tempo. Uma medição por entrada, nenhuma por quadro. */
let KH=null,KHR=null;
/* v53cc: lixeiras, botões de ação da operação (.x) e os chips do topo também ganham ímã/balanço como os outros botões */
const KH_SKIP='#nvPerfil .nv-menu button,#side button,.info-button,.ex-card,.rep-day,.layout-grip,.pr53,.pr53 *,.dk53,.cd,.c53mo,.c53mg button,.c53seg button,.c53moods button,.ac53cats button,.ac53f button,.ac53more,.cp53modes button,.hm53h button,.wh button,.c53dh button,.c53yh button,.c53my button,.gl53set,.qc53f,.ac53,[data-c53dn],[data-ac53c],.seg button,[role=tab]';

/* v53bf — coisas que CRESCEM ao passar o mouse (campos das operações, botões, etc.): no fim da animação o navegador
   tirava a peça da "camada" dela e redesenhava o texto, que dava um pulinho (volta, cresce de leve, volta).
   Agora, no primeiro hover, a peça ganha camada própria e FICA com ela; só é solta quando ninguém está olhando
   (rolagem, troca de aba) ou quando já há muitas guardadas (as mais antigas primeiro). */
const LY_SEL='.op .t,main button,header.top button,dialog button,#side button,#tabs button,.chips button,.cd,.goal-entry,.rep-day,.ac53,.gl53,.c53mo,.c53mg button,main .card';
const LY_KEEP=new Set();
function lyDrop(el){LY_KEEP.delete(el);el&&el.classList.remove('ly53')}
function lyDropAll(){[...LY_KEEP].forEach(lyDrop)}
/* v53bl: quando algo vai MUDAR DE LUGAR (painel abrindo/fechando, itens se reorganizando), as peças com camada
   própria se moviam em frações de pixel e a borda fina ficava borrada/"pulsando" — só nas que já tinham recebido o
   mouse (por isso umas bugavam e outras não). Agora elas soltam a camada antes do movimento. */
window.LY53_DROP=root=>{[...LY_KEEP].forEach(el=>{if(!root||root.contains(el)||el.contains?.(root)||el.compareDocumentPosition(root)&Node.DOCUMENT_POSITION_PRECEDING)lyDrop(el)})};
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=e.target.closest?.(LY_SEL);if(!el||el.classList.contains('ly53'))return;
 el.classList.add('ly53');LY_KEEP.add(el);if(LY_KEEP.size>32)lyDrop(LY_KEEP.values().next().value)},{passive:true});
addEventListener('scroll',()=>{if(LY_KEEP.size){clearTimeout(lyDropAll.t);lyDropAll.t=setTimeout(()=>{[...LY_KEEP].forEach(el=>{if(!el.matches(':hover'))lyDrop(el)})},140)}},{passive:true,capture:true});
document.addEventListener('click',e=>{if(LY_KEEP.size&&e.target.closest?.('#tabs,#side'))setTimeout(()=>[...LY_KEEP].forEach(el=>{if(!el.isConnected||!el.offsetParent)lyDrop(el)}),60)},true);
function khSet(b){
 if(KH===b)return;
 if(KH){KH.classList.remove('k-hov');KH.style.removeProperty('--mgx');KH.style.removeProperty('--mgy')}
 KH=b;KHR=null;
 if(!b)return;
 const r=b.getBoundingClientRect();
 /* v53dc: crescer o botão no hover — escala uniforme (texto cresce junto), menor em botões largos (máx. ~10 px a mais
    de cada lado) e nada em botões que ficam dentro de um painel que corta a borda (.tm). A área do hover acompanha o
    tamanho crescido, para o botão não "soltar" o mouse antes da borda que se vê. */
 let gz=1;if(EF('btnZoom')&&!b.closest('.tm')){const pw=+EP('btnZoom','pw')||5;gz=1+Math.min(pw*.012,pw*2/Math.max(1,r.width));b.style.setProperty('--bz53',gz.toFixed(4))}else b.style.removeProperty('--bz53');
 const gx=r.width*(gz-1)/2,gy=r.height*(gz-1)/2;
 KHR={l:r.left-4-gx,t:r.top-4-gy,r:r.right+4+gx,b:r.bottom+4+gy,cx:r.left+r.width/2,cy:r.top+r.height/2,sx:scrollX,sy:scrollY};
 b.classList.add('k-hov');
 // v31: o balanço ganha uma classe própria que só sai quando a animação TERMINA. Antes ele dependia do
 // :hover e era cortado no meio ao tirar o mouse, e o botão "teleportava" de volta para o ângulo zero.
 if(EF('btnWiggle')&&document.documentElement.dataset.anim==='on'&&!REDUCED_MOTION.matches&&!(b.__wig&&b.__wig.playState==='running')&&b.animate&&b.offsetHeight<=46&&!b.closest('.tm')){   /* v53bp: botões grandes (ex.: Iniciar do cronômetro) não balançam — o canto girava e parecia cortado */
  /* v53bh: balanço como animação SOMADA (só gira), sem mexer na animação de flutuar do botão — ela não reinicia mais.
     v53dc: balanço refeito para ficar LISO. Antes eram 4 pontos com "ease" em cada trecho: o botão parava em cada ponta,
     arrancava de novo e terminava com uma parada seca (parecia travado). Agora é uma oscilação amortecida contínua
     (como um pêndulo que recebeu um toque): começa do zero sem tranco, faz ~1,5 vai-e-vem diminuindo e assenta em zero
     com velocidade zero. 72 pontos com interpolação linear = curva lisa também a 180 Hz. Mais lento e um pouco menor.
     Sem composite:'add' (só existia por causa da flutuação, que saiu): com 'add' o Chrome não manda a animação para a
     placa de vídeo e ela rodava no processador, quadro a quadro, disputando com o resto da página (os trancos). */
  try{const pw=+EP('btnWiggle','pw')||5,sz=+EP('btnWiggle','sz')||5,sp=+EP('btnWiggle','sp')||5,a=.8+pw*.45+sz*.15,N=72,K=[];
   for(let i=0;i<=N;i++){const t=i/N,up=Math.min(1,t/.12),ramp=up*up*(3-2*up),v=a*Math.sin(2*Math.PI*1.5*t)*ramp*(1-t)*(1-t);K.push({rotate:v.toFixed(3)+'deg'})}
   b.__wig=b.animate(K,{duration:Math.max(900,Math.min(2400,2600-sp*150)),easing:'linear'})}catch(_){}}
}
document.addEventListener('animationend',e=>{if(e.animationName==='btnWig')e.target.classList.remove('k-wig')},true);
document.addEventListener('animationcancel',e=>{if(e.animationName==='btnWig')e.target.classList.remove('k-wig')},true);
function khInside(x,y){if(!KHR)return false;const dx=scrollX-KHR.sx,dy=scrollY-KHR.sy;return x>=KHR.l-dx&&x<=KHR.r-dx&&y>=KHR.t-dy&&y<=KHR.b-dy}
document.addEventListener('pointerover',e=>{
 if(e.pointerType==='touch')return;
 const b=e.target.closest?.('button');
 if(b&&!b.disabled&&!b.matches(KH_SKIP)&&b.closest('main,header.top,dialog'))khSet(b);
},{passive:true});
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')khSet(null)},{passive:true});
addEventListener('scroll',()=>{if(KH&&!KH.matches(':hover'))khSet(null)},{passive:true,capture:true});
let BEAM53={c:null};addEventListener('resize',()=>{BEAM53.c=null},{passive:true});addEventListener('scroll',e=>{if(e.target!==document)BEAM53.c=null},{passive:true,capture:true});
document.addEventListener('pointermove',e=>{MX=e.clientX;MY=e.clientY;if(!pointerReady){pointerReady=true;document.documentElement.dataset.pointerReady='1'}const tg=e.target;let c=tg.closest&&tg.closest('.card');if(c!==TILT_ACTIVE&&tiltInside(MX,MY))c=TILT_ACTIVE;
if(EF('trail')&&performance.now()-LT>22){LT=performance.now();PFX.trail('trail',MX,MY)}
if(EF('cursorDust')&&Math.random()<.32)PFX.trail('cursorDust',MX,MY);
FRAME_CARD=c;if(PQ)return;PQ=requestAnimationFrame(()=>{PQ=0;const c=FRAME_CARD;
 // 1) LEITURAS primeiro (medir depois de escrever estilos forçava o navegador a recalcular a página a cada quadro)
 if(KH&&(!KH.isConnected||!khInside(MX,MY)))khSet(null);
 /* v53cm: o retângulo do cartão para o brilho do cursor é medido só ao entrar no cartão (e não a cada quadro:
    medir a cada quadro obrigava o navegador a recalcular os estilos da página inteira antes da hora) */
 let beam=null;if(c&&EF('cursorBeam')){if(BEAM53.c!==c||!c.isConnected){const r=c.getBoundingClientRect();BEAM53={c,left:r.left+scrollX,top:r.top+scrollY,width:r.width,height:r.height}}
  beam={left:BEAM53.left-scrollX,top:BEAM53.top-scrollY,width:BEAM53.width,height:BEAM53.height}}else BEAM53.c=null;
 // 2) ESCRITAS
 const grid=document.getElementById('cursorGridLayer');if(EF('cursorGrid')&&grid){grid.style.setProperty('--mx',MX+'px');grid.style.setProperty('--my',MY+'px')}
 if(EF('spot'))$('#spot').style.transform=`translate3d(${MX}px,${MY}px,0) translate(-50%,-50%)`;
 if(EF('ring'))ring.style.transform=`translate3d(${MX}px,${MY}px,0)`;
 const cursor=$('#cursorUI');if(cursor&&(['cursorDot','cursorOrbit','cursorCross','cursorPulse'].some(EF)))cursor.style.transform=`translate3d(${MX}px,${MY}px,0)`;
 if(beam&&beam.width&&beam.height){c.style.setProperty('--card-mx',((MX-beam.left)/beam.width*100).toFixed(1)+'%');c.style.setProperty('--card-my',((MY-beam.top)/beam.height*100).toFixed(1)+'%')}
 update3DTilt(c,MX,MY);
 // Ímã: usa o centro medido na entrada (não mede de novo) e move por variáveis que a flutuação também usa.
 if(KH&&KHR&&EF('magnet')){const k=EP('magnet','pw')*.04,dx=scrollX-KHR.sx,dy=scrollY-KHR.sy;KH.style.setProperty('--mgx',((MX-(KHR.cx-dx))*k).toFixed(1)+'px');KH.style.setProperty('--mgy',((MY-(KHR.cy-dy))*k).toFixed(1)+'px')}
})});
document.addEventListener('pointerout',e=>{const card=e.target.closest?.('.card');if(card && (!e.relatedTarget || !card.contains(e.relatedTarget)) && !(card===TILT_ACTIVE&&e.relatedTarget&&tiltInside(e.clientX,e.clientY)))clearTilt(card);if(!e.relatedTarget){document.documentElement.dataset.pointerReady='0'}});
document.addEventListener('pointerdown',e=>{if(e.target.closest?.('#tabs button[data-t]'))return; if(EF('cclick'))PFX.click(e.clientX,e.clientY);if(EF('clickRings'))spawnClickFX(e.clientX,e.clientY,'ring',EP('clickRings','pw'),EP('clickRings','sz'),EP('clickRings','sp'));if(EF('clickCard')){const c=e.target.closest('.card,.box');if(c){c.style.setProperty('--clickCard-pw',EP('clickCard','pw'));c.style.setProperty('--clickCard-sz',EP('clickCard','sz'));c.style.setProperty('--clickCard-sp',EP('clickCard','sp'));c.classList.remove('click-thump');void c.offsetWidth;c.classList.add('click-thump');setTimeout(()=>c.classList.remove('click-thump'),900)}}if(!EF('rip'))return;const b=e.target.closest('button');if(!b||b.closest('#side'))return;b.querySelectorAll('.rip').forEach(x=>x.remove());const r=b.getBoundingClientRect(),z=Math.max(r.width,r.height),i=document.createElement('i');i.className='rip';i.style.cssText=`width:${z}px;height:${z}px;left:${e.clientX-r.left-z/2}px;top:${e.clientY-r.top-z/2}px`;b.append(i);setTimeout(()=>i.remove(),1000)});
function shake(el){
 const header=el.querySelector('.sm');if(!header)return;
 header.getAnimations().filter(a=>a.id==='stop-loss-shake').forEach(a=>a.cancel());
 const distance=Math.max(1,Math.min(6,EP('shake','pw')*.58));
 const frames=[0,-1,1,-.85,.85,-.5,.5,0].map(p=>({transform:`translateX(${p*distance}px)`}));
 const a=header.animate(frames,{duration:Math.max(200,Math.round(1600/EP('shake','sp'))),easing:'ease-in-out'});
 a.id='stop-loss-shake';
}
function commitFinalValue(t){if(updPending){cancelAnimationFrame(updPending);updPending=0}
 const el=t.closest('.op');if(!el)return;
 const o=S.ops.find(x=>x.id===el.dataset.id);if(!o)return;
 const raw=t.value.trim();
 if(raw===''||!t.validity.valid||!Number.isFinite(Number(raw))){
   t.setCustomValidity(IS_MOBILE?'Digite um valor válido e toque no botão ✓.':'Digite um valor válido e pressione Enter.');
   t.reportValidity();
   t.addEventListener('input',()=>t.setCustomValidity(''),{once:true});
   return;
 }
 const next=Number(raw),previous=o.f;
 if(previous===next){delete t.dataset.draft;return;}
 const prevStatus=R.find(x=>x.o.id===o.id)?.st;
 o.f=next;delete o.statusLock;delete o.pnlBasis;delete o.balanceAfterFinal;delete t.dataset.draft;
 upd();
 const result=R.find(x=>x.o.id===o.id);
 if(!result)return;
 // Somente o Enter, nunca input/change/blur, executa esta rotina.
 if(result.st==='win'&&prevStatus!=='win'&&EF('conf')){
   const bounds=el.getBoundingClientRect();
   PFX.confetti(bounds.left+bounds.width/2,bounds.top+45);
 }
 if(result.st==='loss'&&prevStatus!=='loss'&&EF('shake'))shake(el);
}
document.addEventListener('keydown',e=>{
 const t=e.target;
 const mobile=document.documentElement.dataset.mobileApp==='1';
 if(!(e.key==='Enter'||(mobile&&e.key==='Tab'))||e.repeat||e.isComposing||!t.matches?.('.op [data-f="f"]'))return;
 e.preventDefault();commitFinalValue(t);if(mobile)t.blur();
});
function spawnClickFX(x,y,kind,pw,sz,sp){
 const n=document.createElement('i');n.className='click-fx '+kind;
 n.style.cssText=`left:${x}px;top:${y}px;--sz:${sz};--pw:${pw};--sp:${sp}`;
 document.body.append(n);
 let closing=false;
 const finish=()=>{if(closing||!n.isConnected)return;closing=true;
  if(S.set.anim==='off'||window.matchMedia('(prefers-reduced-motion: reduce)').matches||!n.animate){n.remove();return}
  try{const a=n.animate([{opacity:1,filter:'blur(0px)'},{opacity:0,filter:'blur(2px)'}],{duration:150,easing:MOT.in,fill:'forwards'});
   a.finished.then(()=>n.remove(),()=>n.remove());setTimeout(()=>n.remove(),190)
  }catch(_){n.remove()}
 };
 n.addEventListener('animationend',finish,{once:true});setTimeout(finish,2200);
}

setInterval(()=>{if(document.hidden)return;R.forEach(r=>{if(!r.o.run)return;
 const card=document.querySelector(`.op[data-id="${r.o.id}"]`);if(!card)return;
 const timer=card.querySelector('[data-k=tmv]'),value=clk(dur(r.o));if(timer&&timer.textContent!==value)timer.textContent=value;
 paintOperationTime(card,r.o);
})},1000);

/* v53br — janelas flutuantes leves: enquanto uma janela (anotação, salvar layout, evolução etc.) está aberta,
   o fundo animado e as animações da página atrás dela ficam pausados. Ao fechar, tudo volta de onde parou. */
var DLG_OPEN=false;
function dlgSync(){const o=!!document.querySelector('dialog[open]');if(o===DLG_OPEN)return;DLG_OPEN=o;if(FX.wk)fxWRun();
 document.documentElement.classList.toggle('k-dlg',o);
 if(!o&&!document.hidden&&(fxCfg().on||PFX.backCount()))fxKick()}
new MutationObserver(dlgSync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});


/* v53dj — 180 Hz: animações infinitas de coisas que não aparecem ficam pausadas. As abas escondidas (content-visibility:hidden)
   e os dias/meses recolhidos (visibility:hidden) continuam montados ("sempre prontos"), e as animações infinitas dentro deles
   (flutuar, halo, fichas girando, desenhos, brilho das barras…) seguiam rodando: o Chrome não as manda para a placa de vídeo
   ("sem mudança visível") e as recalculava no processador a CADA quadro, o que ainda obrigava a página inteira a montar um
   quadro novo 180×/s. Pausadas enquanto escondidas; continuam de onde pararam quando aparecem. Só animações CSS infinitas
   dentro do <main>: entradas/saídas e transições não são tocadas. */
(()=>{
 if(typeof document==='undefined'||!document.getAnimations)return;
 const MINE=new Set();let pend=0,last=0;
 const hid=el=>{
  if(!el.closest('main'))return false;
  if(el.closest('main>section[hidden]'))return true;
  if(typeof el.checkVisibility==='function')return !el.checkVisibility({visibilityProperty:true,checkVisibilityCSS:true});
  return false;
 };
 function sweep(){pend=0;last=performance.now();
  let list;try{list=document.getAnimations()}catch(_){return}
  for(const a of list){
   if(typeof CSSAnimation!=='undefined'&&!(a instanceof CSSAnimation))continue;
   const e=a.effect,el=e&&e.target;if(!el||!el.closest)continue;
   let inf=false;try{inf=e.getTiming().iterations===Infinity}catch(_){}
   if(!inf)continue;
   if(hid(el)){if(a.playState==='running'){try{a.pause();MINE.add(a)}catch(_){}}}
   else if(MINE.has(a)){MINE.delete(a);try{a.play()}catch(_){}}
  }
  for(const a of MINE){const el=a.effect&&a.effect.target;if(!el||!el.isConnected||a.playState==='idle')MINE.delete(a)}
 }
 /* v53dk: o que APARECE volta a animar na hora (no mesmo instante da mudança, sem varredura e sem esperar);
    o que SOME só é pausado depois, com a página quieta (requestIdleCallback). A v53dj fazia as duas coisas na mesma
    varredura 110–560 ms depois de trocar de aba: bem no meio da entrada da aba e do hover, dezenas de animações eram
    retomadas de uma vez e o document.getAnimations() recalculava o estilo de tudo que anima. */
 const wake=root=>{for(const a of MINE){const el=a.effect&&a.effect.target;
   if(!el||!el.isConnected||a.playState==='idle'){MINE.delete(a);continue}
   if(root.contains(el)&&!hid(el)){MINE.delete(a);try{a.play()}catch(_){}}}};
 const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:1200}):f=>setTimeout(f,400);
 const soon=()=>{if(pend)return;pend=setTimeout(()=>idle(()=>sweep()),Math.max(250,700-(performance.now()-last)))};
 const later=()=>{if(performance.now()-last>2000&&!pend)idle(()=>{if(!pend)sweep()})};
 function start(){
  const main=document.querySelector('main');if(!main)return;
  // trocar de aba (hidden), abrir/recolher dia, mês ou operação (classe "col" do grupo), <details> abrindo/fechando
  // (classes de hover não contam)
  new MutationObserver(ms=>{let hideSome=false;for(const m of ms){const t=m.target;let shown;
    if(m.attributeName==='class'){if(t.tagName!=='SECTION')continue;const was=/(^|\s)col(\s|$)/.test(m.oldValue||'');const now=t.classList.contains('col');if(was===now)continue;shown=!now}
    else if(m.attributeName==='open'){if(t.tagName!=='DETAILS')continue;shown=t.open}
    else shown=!t.hidden;
    if(shown){if(MINE.size)wake(t)}else hideSome=true}
   if(hideSome)soon()})
   .observe(main,{attributes:true,attributeFilter:['hidden','class','open'],attributeOldValue:true,subtree:true});
  // as abas escondidas são redesenhadas aos poucos (ready.js): de vez em quando, pausa o que nasceu lá
  setInterval(later,2500);
  idle(()=>sweep());
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
