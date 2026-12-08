/* Controle de Banca · particles.js
   Motor de partículas único para rastro do mouse, poeira, faíscas de clique, confete e exclusão.
   • Formas: círculo, quadrado, losango, triângulo, estrela, coração, anel, cruz, hexágono, faísca e moeda.
   • Cores: do tema, do fundo animado, arco-íris, personalizada ou a cor do próprio elemento (exclusão).
   • Bloom: halo luminoso pré-renderizado em "sprites" (barato: nenhum shadowBlur por quadro).
   • Mistura normal ou aditiva (luz), camada atrás ou na frente do conteúdo.
   O canvas da frente (#fxTop) só anima enquanto houver partículas vivas; parado, não custa nada. */
const PFX=(()=>{
 'use strict';
 const SHAPES=[['circle','Círculo'],['square','Quadrado'],['diamond','Losango'],['triangle','Triângulo'],['star','Estrela'],['heart','Coração'],['ring','Anel'],['plus','Cruz'],['hex','Hexágono'],['spark','Faísca (traço)'],['coin','Moeda 🪙']];
 const CMODES=[['theme','Cores do tema'],['fx','Cores do fundo animado'],['party','Festa (fundo + dourado)'],['rainbow','Arco-íris'],['custom','Cor personalizada'],['element','Cor do elemento']];
 const BLENDS=[['normal','Normal'],['add','Luz (aditiva)']];
 // Efeitos que usam este motor e seus padrões (compatíveis com as versões anteriores).
 const KEYS={
  trail:{shape:'',cmode:'fx',col:'#ffffff',bloom:0,blend:'normal',layer:'back',life:5},
  cursorDust:{shape:'circle',cmode:'fx',col:'#ffffff',bloom:0,blend:'normal',layer:'back',life:5},
  cclick:{shape:'circle',cmode:'party',col:'#ffffff',bloom:0,blend:'normal',layer:'front'},
  conf:{shape:'',cmode:'party',col:'#ffd54f',bloom:0,blend:'normal',layer:'front'},
  exit:{shape:'',cmode:'theme',col:'#ffffff',bloom:0,blend:'normal',grav:0}
 };
 const STR=new Set(['shape','cmode','col','blend','layer','ty','dir','particles','ecol','ccol']);
 const S0=64,HALF=S0/2;            // tamanho do sprite base
 const sprites=new Map();
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const allowed=()=>typeof S!=='undefined'&&S&&S.set.anim!=='off'&&!reduced();

 /* ---------- desenho das formas (em um quadrado de raio 1, centralizado) ---------- */
 function path(c,shape){
  c.beginPath();
  switch(shape){
   case 'square':c.rect(-.82,-.82,1.64,1.64);break;
   case 'diamond':c.moveTo(0,-1);c.lineTo(.78,0);c.lineTo(0,1);c.lineTo(-.78,0);c.closePath();break;
   case 'triangle':c.moveTo(0,-1);c.lineTo(.92,.72);c.lineTo(-.92,.72);c.closePath();break;
   case 'star':for(let i=0;i<10;i++){const r=i%2?.42:1,a=-Math.PI/2+i*Math.PI/5;i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();break;
   case 'heart':c.moveTo(0,.92);c.bezierCurveTo(-1.25,.05,-.72,-1.05,0,-.42);c.bezierCurveTo(.72,-1.05,1.25,.05,0,.92);c.closePath();break;
   case 'plus':c.rect(-.28,-1,.56,2);c.rect(-1,-.28,2,.56);break;
   case 'hex':for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;i?c.lineTo(Math.cos(a),Math.sin(a)):c.moveTo(Math.cos(a),Math.sin(a))}c.closePath();break;
   default:c.arc(0,0,1,0,Math.PI*2);
  }
 }
 function sprite(shape,color,bloom){
  const b=Math.max(0,Math.min(10,Math.round(bloom||0))),key=shape+'|'+color+'|'+b;
  let sp=sprites.get(key);if(sp)return sp;
  const cv=document.createElement('canvas');cv.width=cv.height=S0;
  const c=cv.getContext('2d'),r=b?11:20;    // com bloom a forma fica menor e o halo ocupa a margem
  c.translate(HALF,HALF);
  const draw=()=>{
   if(shape==='coin'){c.font=`${r*2}px serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('🪙',0,1);return}
   if(shape==='spark'){c.save();c.scale(r*1.5,r*.22);const g=c.createLinearGradient(-1,0,1,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.75,color);g.addColorStop(1,'#fff');c.fillStyle=g;c.beginPath();c.ellipse(0,0,1,1,0,0,Math.PI*2);c.fill();c.restore();return}
   c.save();c.scale(r,r);path(c,shape);
   if(shape==='ring'){c.restore();c.save();c.lineWidth=r*.34;c.strokeStyle=color;c.beginPath();c.arc(0,0,r*.78,0,Math.PI*2);c.stroke();c.restore();return}
   c.fillStyle=color;c.fill('evenodd');c.restore();
  };
  if(b){
   // halo em camadas: um blur largo e fraco + um blur curto e forte + o núcleo
   c.save();c.shadowColor=color;c.shadowBlur=4+b*2.2;c.globalAlpha=.55+b*.03;draw();c.restore();
   c.save();c.shadowColor=color;c.shadowBlur=2+b*.8;draw();c.restore();
   c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(.6,b*.06);c.scale(.55,.55);draw();c.restore();
  }else draw();
  if(sprites.size>500)sprites.clear();
  sprites.set(key,cv);return cv;
 }
 /* ---------- cores ---------- */
 let themeCache=null,themeStamp=0;
 function themeColors(){
  const now=performance.now();if(themeCache&&now-themeStamp<1500)return themeCache;
  const cs=getComputedStyle(document.documentElement);
  themeCache=['--ok','--bank','--win','--date','--loss'].map(v=>cs.getPropertyValue(v).trim()).filter(Boolean);themeStamp=now;
  return themeCache.length?themeCache:['#2ecc71','#7e57c2','#00acc1'];
 }
 function elementColor(el){
  if(!el)return null;
  const cs=getComputedStyle(el);
  const cand=[cs.getPropertyValue('--op-accent'),cs.getPropertyValue('--tc'),cs.borderTopColor,cs.borderLeftColor].map(x=>(x||'').trim()).find(x=>x&&!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(x)&&!x.startsWith('var('));
  return cand||null;
 }
 function palette(cfg,el){
  const m=cfg.cmode||'theme';
  if(m==='custom')return [cfg.col||'#ffffff'];
  if(m==='rainbow')return null;
  if(m==='fx')return (S.set.fx.cols||[]).slice(0,3);
  if(m==='party')return [...(S.set.fx.cols||[]),'#ffd54f','#ef5350'];
  if(m==='element'){const c=elementColor(el);return c?[c,c,'#ffffff']:themeColors()}
  return themeColors();
 }
 const rainbow=()=>`hsl(${Math.round(Math.random()*23)*15} 95% 62%)`;
 function pick(pal,i){return pal?pal[i%pal.length]:rainbow()}

 /* ---------- camadas ---------- */
 const front={ps:[],cv:null,cx:null,w:0,h:0,raf:0,last:0};
 const back={ps:[]};
 function sizeFront(){
  if(!front.cv)return;
  const mode=S?.set?.perf||'smooth',d=Math.min(mode==='max'?2:mode==='save'?1:1.5,devicePixelRatio||1);
  front.w=innerWidth;front.h=innerHeight;
  const W=Math.round(front.w*d),H=Math.round(front.h*d);
  if(front.cv.width!==W)front.cv.width=W;if(front.cv.height!==H)front.cv.height=H;
  front.cx.setTransform(d,0,0,d,0,0);
 }
 function init(){
  front.cv=document.getElementById('fxTop');
  if(!front.cv)return;
  front.cx=front.cv.getContext('2d');
  sizeFront();
  let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(sizeFront,80)},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){front.ps.length=0;front.cx?.clearRect(0,0,front.w,front.h)}});
 }
 function kick(){if(!front.raf&&front.ps.length&&!document.hidden){front.last=performance.now();front.raf=requestAnimationFrame(loop)}}
 function stepList(list,dt){
  for(let i=list.length-1;i>=0;i--){
   const p=list[i];p.t+=dt;
   if(p.t>=p.life){list[i]=list[list.length-1];list.pop();continue}
   p.vx*=Math.pow(p.drag,dt*60);p.vy=p.vy*Math.pow(p.drag,dt*60)+p.g*dt;
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
  }
 }
 function render(c,list,dpr){
  let blend='';
  for(const p of list){
   const k=p.t/p.life,a=p.a*(k<p.fin?k/p.fin:1)*(1-Math.pow(k,1.6)),sz=p.size*(p.shrink?1-k*.75:1);
   if(a<=.003||sz<=.15)continue;
   const want=p.add?'lighter':'source-over';if(want!==blend){c.globalCompositeOperation=want;blend=want}
   const rot=p.shape==='spark'?Math.atan2(p.vy,p.vx):p.rot,sc=sz/(p.bloom?11:20)*(p.shape==='spark'?1.2:1);
   const cos=Math.cos(rot)*sc,sin=Math.sin(rot)*sc;
   c.globalAlpha=Math.min(1,a);
   c.setTransform(cos*dpr,sin*dpr,-sin*dpr,cos*dpr,p.x*dpr,p.y*dpr);
   c.drawImage(p.img,-HALF,-HALF);
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=1;
 }
 function loop(now){
  front.raf=0;
  const dt=Math.min(.05,Math.max(0,(now-front.last)/1000));front.last=now;
  const c=front.cx;if(!c)return;
  const dpr=front.cv.width/Math.max(1,front.w);
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,front.cv.width,front.cv.height);
  stepList(front.ps,dt);render(c,front.ps,dpr);
  if(front.ps.length)front.raf=requestAnimationFrame(loop);
 }
 /* Chamado pelo fundo animado (effects.js) a cada quadro para desenhar a camada de trás. */
 function drawBack(ctx,dt){
  if(!back.ps.length)return;
  stepList(back.ps,dt);
  const m=ctx.getTransform();
  render(ctx,back.ps,m.a||1);
  ctx.setTransform(m);
 }
 /* ---------- emissão ---------- */
 const MAX={front:1100,back:260};
 function make(o,i,pal){
  const shape=o.shape||'circle',col=pick(pal,i),bloom=+o.bloom||0;
  const ang=(o.angle??(-Math.PI/2))+(Math.random()-.5)*(o.spread??Math.PI*2),sp=(o.speed||0)*(.45+Math.random()*.75);
  return {x:o.x+(o.jx?(Math.random()-.5)*o.jx:0),y:o.y+(o.jy?(Math.random()-.5)*o.jy:0),vx:Math.cos(ang)*sp+(o.vx||0),vy:Math.sin(ang)*sp+(o.vy||0),
   g:o.grav||0,drag:o.drag??.985,t:0,life:(o.life||1)*(.75+Math.random()*.5),fin:o.fadeIn??.08,a:o.alpha??1,
   size:(o.size||6)*(.7+Math.random()*.6),rot:Math.random()*6.283,vr:(o.spin??3)*(Math.random()-.5)*2,
   shape,add:o.blend==='add',bloom,shrink:o.shrink!==false,img:sprite(shape,col,bloom)};
 }
 function emit(o){
  if(!allowed())return;
  const layer=o.layer==='back'?back:front,n=Math.max(1,Math.round(o.count||1));
  const pal=o.pal||palette(o,o.el);
  for(let i=0;i<n;i++){if(layer.ps.length>=MAX[o.layer==='back'?'back':'front'])layer.ps.shift();layer.ps.push(make(o,i+(o.offset||0),pal))}
  if(layer===front)kick();else if(typeof fxKick==='function')fxKick();
 }
 const backCount=()=>back.ps.length;
 /* Configuração efetiva de um efeito (com os padrões e a migração do antigo "Estilo"). */
 function cfg(k){
  const e=S.set.fx.ef[k]||{},d=KEYS[k]||{},o={...d,...e};
  if(!o.shape){
   if(k==='trail')o.shape={star:'star',spark:'spark'}[e.ty]||'circle';
   else if(k==='conf')o.shape={circle:'circle',coin:'coin'}[e.ty]||'square';
   else if(k==='exit')o.shape={dust:'circle',shards:'triangle',stars:'star',spark:'spark'}[e.particles]||'spark';
  }
  return o;
 }
 /* Rastro do mouse e poeira (uma partícula por chamada, limitada no pointermove). */
 function trail(k,x,y){
  const o=cfg(k),pw=+o.pw||5,sz=+o.sz||5,sp=+o.sp||5,life=(+o.life||5)/5;
  if(k==='cursorDust')emit({...o,x,y,jx:30,jy:30,count:1,size:1.2+sz*.55,life:(.6+5/sp*.35)*life,speed:6+sp*2,alpha:Math.min(1,.2+pw*.07),drag:.97,spin:1.2});
  else emit({...o,x,y,count:1,size:2+sz*1.1,life:(.35+(10-sp)*.07)*life,speed:o.shape==='spark'?40+sp*12:4,alpha:Math.min(1,.18+pw*.085),drag:.94,spin:2,fadeIn:.02});
 }
 /* Faíscas de clique. */
 function click(x,y){
  const o=cfg('cclick'),pw=+o.pw||5,sz=+o.sz||5,sp=+o.sp||5;
  emit({...o,x,y,count:6+pw*3,size:2+sz*.8,speed:(140+sp*45)*(.6+sz*.06),life:.45+(10-sp)*.04+sz*.03,grav:380,drag:.94,alpha:.95});
 }
 /* Confete ao bater o Stop Win. */
 function confetti(x,y){
  const o=cfg('conf'),pw=+o.pw||5,sz=+o.sz||5,sp=+o.sp||5,sc=sz/5;
  /* v53cw: tamanho na mesma escala das partículas da exclusão (antes 7 px de raio no tamanho 5, quase o dobro das
     da exclusão: o confete do Stop Win parecia "grandão"). Tamanho 5 = 4 px, igual às estrelas/triângulos de excluir. */
  emit({...o,x,y,count:Math.min(140,pw*12),size:(2.4+1.6*sc)*(o.shape==='coin'?1.5:1),speed:(260+sp*55)*Math.max(.6,sc),angle:-Math.PI/2,spread:Math.PI*1.25,life:1.6+(10-sp)*.12,grav:720,drag:.985,spin:6,alpha:1,shrink:false});
 }
 /* Exclusão: partículas nascem em toda a área visível da caixa e saem na direção escolhida. */
 function burstRect(el,dir){
  if(!el?.isConnected)return;
  const o=cfg('exit');if(o.particles==='none')return;
  const r=el.getBoundingClientRect();
  const L=Math.max(0,r.left),T=Math.max(0,r.top),R=Math.min(innerWidth,r.right),B=Math.min(innerHeight,r.bottom),W=R-L,H=B-T;
  if(W<=0||H<=0)return;
  const power=+o.pw||5,ps=Math.max(1,Math.min(10,+o.pSpeed||5)),psz=Math.max(1,Math.min(10,+o.pSize||5)),pr=Math.max(1,Math.min(10,+o.pRange||5));
  const n=Math.min(170,Math.max(18,Math.round(12+power*2.2+(W*H/10000)*(.8+power*.12))));
  const v=({left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]})[dir]||[-1,0];
  const pal=palette(o,el.matches?.('.op,.box,.card')?el:el.closest?.('.op,.box,.card')||el);
  const life=Math.max(.32,Math.min(1.2,.56*Math.sqrt(5/ps)));
  const base=(22+pr*16)/life*1.3,shape=o.shape;
  const sizeK=.45+psz*.125,baseSize=shape==='spark'?2.6:shape==='circle'?(o.particles==='dust'?1.6:2.4):3.8;
  const cols=Math.max(1,Math.ceil(Math.sqrt(n*W/H))),rows=Math.max(1,Math.ceil(n/cols)),cx=L+W/2,cy=T+H/2;
  const grav=(+o.grav||0)*70;
  for(let i=0;i<n;i++){
   const col=i%cols,row=Math.floor(i/cols)%rows;
   const x=L+(col+.12+Math.random()*.76)*W/cols,y=T+(row+.12+Math.random()*.76)*H/rows;
   const ang=Math.atan2((y-cy)/Math.max(1,H/2),(x-cx)/Math.max(1,W/2))+(Math.random()-.5)*1.15;
   emit({...o,pal,offset:i,x,y,count:1,angle:ang,spread:0,speed:base,vx:v[0]*base*.36,vy:v[1]*base*.36,size:baseSize*sizeK,life,grav,drag:.955,alpha:.96,spin:shape==='spark'?0:5,fadeIn:.15});
  }
 }
 /* Prévia: uma pequena explosão no centro de um elemento (botão ▶ Testar). */
 function preview(k,el){
  const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  if(k==='conf')return confetti(x,y);
  if(k==='cclick')return click(x,y);
  if(k==='exit'){const box=document.createElement('div');box.className='pfx-preview-box';box.style.cssText=`left:${r.left}px;top:${r.top-70}px;width:${Math.max(140,r.width)}px`;box.textContent='Prévia da exclusão';document.body.append(box);requestAnimationFrame(()=>{burstRect(box,S.set.fx.ef.exit?.dir||'left');box.remove()});return}
  const o=cfg(k);
  for(let i=0;i<26;i++)setTimeout(()=>{const a=i/26*Math.PI*2;trail(k,x+Math.cos(a)*48,y+Math.sin(a)*22)},i*16);
 }
 return {SHAPES,CMODES,BLENDS,KEYS,STR,init,emit,trail,click,confetti,burstRect,drawBack,backCount,preview,cfg,clear:()=>{front.ps.length=0;back.ps.length=0}};
})();
