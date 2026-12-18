/* v53dj — desenho do fundo animado (antes dentro do fxLoop do effects.js). Fica aqui para rodar tanto na página
   (modo antigo) quanto no worker abaixo, que desenha o fundo FORA da página. ST={ps,t,w,h}; spr(cor)=sprite da aurora. */
function FX53_DRAW(x,ST,f,col,dt,spr){
 ST.t+=dt;const W=ST.w,H=ST.h,pw=f.pw,z=f.sz/5,sp=(.4+pw*.15)*(f.sp/5),t=ST.t,ty=f.type;x.clearRect(0,0,W,H);
if(f.on){
 if(ty==='snow'||ty==='meteor'||ty==='firefly'||ty==='bokeh'){
  ST.ps.forEach(p=>{
   const size=(ty==='bokeh'?6:ty==='firefly'?2.4:ty==='meteor'?2.5:1.25)*p.r*z;
   if(ty==='meteor'){
    p.x+=p.v*sp*50*dt;p.y+=p.v*sp*37*dt;
    if(p.x>W+40||p.y>H+40){p.x=-40;p.y=Math.random()*H}
    x.strokeStyle=col[p.c];x.lineWidth=size;x.globalAlpha=.07+pw*.026;
    x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.v*30*z,p.y-p.v*23*z);x.stroke();
   }else{
    p.y+=(ty==='snow'?1:ty==='bokeh'?-1:.15)*p.v*sp*15*dt;
    p.x+=Math.sin(t*.6+p.p)*p.v*4*dt;
    if(p.y>H+25)p.y=-20;if(p.y< -25)p.y=H+20;
    x.fillStyle=ty==='snow'?'#f4faff':col[p.c];
    x.globalAlpha=(.08+pw*.024)*(ty==='firefly'?.3+.7*Math.abs(Math.sin(t*sp+p.p)):1);
    x.beginPath();x.arc(p.x,p.y,size,0,Math.PI*2);x.fill();
   }
  });
 }else if(ty==='const'){
  ST.ps.forEach((p,i)=>{p.x+=Math.sin(t*.2+p.p)*7.2*sp*dt;p.y+=Math.cos(t*.2+p.p)*6*sp*dt;
   x.fillStyle=col[p.c];x.globalAlpha=.1+pw*.033;x.beginPath();x.arc(p.x,p.y,p.r*z*.65,0,Math.PI*2);x.fill();
   ST.ps.slice(i+1,i+8).forEach(q=>{const d=Math.hypot(p.x-q.x,p.y-q.y);if(d<190*z){x.strokeStyle=col[p.c];x.globalAlpha=(.05+pw*.016)*(1-d/(200*z));x.lineWidth=.7;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.stroke()}});
  });
 }else if(ty==='grid'){
  const step=Math.max(32,78*z);x.strokeStyle=col[0];x.lineWidth=.65;x.globalAlpha=.035+pw*.011;
  for(let px=(t*sp*5)%step;px<W;px+=step){x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke()}
  for(let py=(t*sp*9)%step;py<H;py+=step){x.beginPath();x.moveTo(0,py);x.lineTo(W,py);x.stroke()}
 }else if(ty==='orbit'||ty==='rings'||ty==='radar'){
  const cx=W*.5,cy=H*.53,max=Math.min(W,H)*.48*z;
  for(let k=0;k<5;k++){
   const radius=ty==='rings'?((t*sp*19+k*max/4)%max):max*(.28+k*.16);
   x.strokeStyle=col[k%3];x.lineWidth=ty==='rings'?2:1;
   x.globalAlpha=(.045+pw*.012)*(ty==='rings'?(1-radius/max):1);
   x.beginPath();x.arc(cx,cy,radius,0,ty==='orbit'?Math.PI*1.3:Math.PI*2);x.stroke();
   if(ty==='orbit'){
    const a=t*sp*.23*(k%2?-1:1)+k;
    x.fillStyle=col[k%3];x.globalAlpha=.15+pw*.036;
    x.beginPath();x.arc(cx+radius*Math.cos(a),cy+radius*Math.sin(a),Math.max(1,z*2.7),0,Math.PI*2);x.fill();
   }
  }
  if(ty==='radar'){
   x.strokeStyle=col[0];x.globalAlpha=.1+pw*.024;x.lineWidth=2*z;
   x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+max*Math.cos(t*sp*.6),cy+max*Math.sin(t*sp*.6));x.stroke();
  }
 }else if(ty==='grid3d'){
  // Grade 3D: piso em perspectiva que corre em direção à tela, com brilho no horizonte.
  const hz=H*.44,vx=W/2,rows=16,cols=18,mv=(t*sp*.32)%1;
  const g=x.createLinearGradient(0,hz-90*z,0,hz+30);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.75,col[1]);g.addColorStop(1,'rgba(0,0,0,0)');
  x.globalAlpha=.05+pw*.014;x.fillStyle=g;x.fillRect(0,hz-90*z,W,120*z);
  x.lineWidth=1;x.strokeStyle=col[0];
  for(let i=0;i<rows;i++){const d=(i+mv)/rows,p=d*d*d,yy=hz+(H-hz)*p;x.globalAlpha=(.02+pw*.016)*Math.min(1,p*2.4);x.beginPath();x.moveTo(0,yy);x.lineTo(W,yy);x.stroke()}
  x.strokeStyle=col[2];
  for(let i=-cols;i<=cols;i++){x.globalAlpha=(.025+pw*.011)*(1-Math.abs(i)/cols*.6);x.beginPath();x.moveTo(vx+i*5*z,hz);x.lineTo(vx+i*(W/cols)*1.9*z,H);x.stroke()}
 }else if(ty==='warp'){
  // Viagem estelar: estrelas em 3D vindo na direção da tela (projeção em perspectiva).
  const cx=W/2,cy=H/2,f=Math.max(W,H)*.5;
  ST.ps.forEach(p=>{
   if(p.wz===undefined){p.wx=(Math.random()-.5)*2;p.wy=(Math.random()-.5)*2;p.wz=.08+Math.random()}
   const oz=p.wz;p.wz-=dt*sp*.16*p.v;
   if(p.wz<=.06){p.wx=(Math.random()-.5)*2;p.wy=(Math.random()-.5)*2;p.wz=1.1;return}
   const tz=Math.min(1.1,p.wz+.03+sp*.007),sx2=cx+p.wx/p.wz*f*.5,sy2=cy+p.wy/p.wz*f*.5,px=cx+p.wx/tz*f*.5,py=cy+p.wy/tz*f*.5,k=1-p.wz/1.1;
   x.globalAlpha=Math.min(.9,(.08+pw*.07)*Math.min(1,k*1.6));x.strokeStyle=col[p.c];x.lineWidth=Math.max(.7,k*2.8*z);x.lineCap='round';
   x.beginPath();x.moveTo(px,py);x.lineTo(sx2,sy2);x.stroke();
  });
 }else if(ty==='cubes'){
  // Cubos em arame girando em 3D e subindo devagar.
  const E=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],Vt=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  ST.ps.slice(0,Math.max(3,Math.round(3+pw*.9))).forEach((p,i)=>{
   p.y-=p.v*sp*7*dt;if(p.y<-90)p.y=H+90;
   const sz=(16+p.r*8)*z,a=t*sp*.22*p.v+p.p,b=t*sp*.15+p.p*1.7,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
   const P=Vt.map(([vx,vy,vz])=>{const X=vx*ca-vz*sa;let Z=vx*sa+vz*ca;const Y=vy*cb-Z*sb;Z=vy*sb+Z*cb;const k=3.4/(3.4+Z);return [p.x+X*sz*k,p.y+Y*sz*k,Z]});
   x.strokeStyle=col[i%3];x.lineWidth=1.2;
   E.forEach(([m,n])=>{x.globalAlpha=(.05+pw*.024)*(1.15-(P[m][2]+P[n][2])/4);x.beginPath();x.moveTo(P[m][0],P[m][1]);x.lineTo(P[n][0],P[n][1]);x.stroke()});
  });
 }else if(ty==='helix'){
  // Hélice dupla girando: profundidade muda o tamanho e o brilho de cada ponto.
  const N=Math.round(36+pw*5),cy=H*.52,amp=H*.17*z;
  for(let i=0;i<N;i++){const u=i/N,X=u*W+W/N/2,ph=u*Math.PI*5+t*sp*.55;
   for(let k=0;k<2;k++){const a=ph+k*Math.PI,Y=cy+Math.sin(a)*amp,Z=Math.cos(a);x.globalAlpha=(.05+pw*.03)*(.55+Z*.45);x.fillStyle=col[k];x.beginPath();x.arc(X,Y,Math.max(.6,(2.4+Z*1.4)*z),0,6.283);x.fill()}
   if(i%2===0){x.globalAlpha=.025+pw*.007;x.strokeStyle=col[2];x.lineWidth=1;x.beginPath();x.moveTo(X,cy+Math.sin(ph)*amp);x.lineTo(X,cy-Math.sin(ph)*amp);x.stroke()}
  }
 }
else if(ty==='wave'){for(let k=0;k<3;k++){x.beginPath();x.strokeStyle=col[k];x.globalAlpha=.1+pw*.03;x.lineWidth=2*z;for(let i=0;i<=W;i+=8){const y=H*(.62+k*.12)+Math.sin(i/(140+k*60)+t*sp*(1+k*.3))*(8+pw*5)*z;i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke()}}
else if(ty==='aur'){for(let k=0;k<3;k++){const cx=W*(.5+.4*Math.sin(t*sp*.2+k*2.1)),cy=H*(.45+.3*Math.cos(t*sp*.17+k*1.7)),r=Math.max(W,H)*.45*z;x.globalAlpha=.04+pw*.022;x.drawImage(spr(col[k]),cx-r,cy-r,r*2,r*2)}}
else ST.ps.forEach(p=>{if(ty==='star'){x.globalAlpha=(.2+.8*Math.abs(Math.sin(t*(.6+p.v)*sp+p.p)))*(.15+pw*.07);x.fillStyle=col[p.c];x.beginPath();x.arc(p.x,p.y,p.r*.6*z,0,6.283);x.fill()}
else if(ty==='rain'){p.y+=p.v*sp*60*dt;if(p.y>H+10){p.y=-10;p.x=Math.random()*W}p.digitTime=(p.digitTime||0)+dt;if(p.digitTime>1.4){p.digitTime-=1.4;p.d=Math.floor(Math.random()*10)}x.globalAlpha=.1+pw*.04;x.fillStyle=col[p.c];x.font=(14*z)+'px monospace';x.fillText(p.d,p.x,p.y)}
else if(ty==='bub'){p.y-=p.v*sp*25*dt;p.x+=Math.sin(t+p.p)*10*dt;if(p.y<-30)p.y=H+30;x.globalAlpha=.1+pw*.04;x.strokeStyle=col[p.c];x.lineWidth=1.5;x.beginPath();x.arc(p.x,p.y,p.r*4*z,0,6.283);x.stroke()}
else{p.y-=p.v*sp*30*(ty==='chip'?-.6:1)*dt;p.x+=Math.sin(t*.6+p.p)*12*dt;if(p.y<-20)p.y=H+20;if(p.y>H+20)p.y=-20;
if(ty==='part'){x.globalAlpha=.12+pw*.035;x.fillStyle=col[p.c];x.beginPath();x.arc(p.x,p.y,p.r*z,0,6.283);x.fill()}else{x.globalAlpha=.1+pw*.04;x.font=(p.r*7*z)+'px serif';x.fillText('🪙',p.x,p.y)}}})}
}

/* v53dj — 180 Hz: o FUNDO ANIMADO roda num "worker" (outra linha de execução) que desenha direto num OffscreenCanvas.
   Antes o fxLoop da página redesenhava o canvas de tela cheia a cada quadro e, com isso, obrigava o navegador a montar um
   quadro novo da página inteira (estilo de todas as animações + camadas) 180×/s, mesmo com tudo parado: era o que
   travava. Agora a página fica livre e as animações de CSS rodam sozinhas na placa de vídeo.
   Este mesmo arquivo é carregado como worker (new Worker('particles.js')), por isso não precisa de arquivo novo. */
if(typeof document==='undefined'&&typeof self!=='undefined'&&typeof postMessage==='function'){(()=>{
 const ST={ps:[],t:0,w:0,h:0};let x=null,f={on:false},cols=['#ffffff','#ffffff','#ffffff'],mode='smooth',run=false,raf=0,l=0,lastDraw=0,seedType=null,d=1;
 const RAF=typeof self.requestAnimationFrame==='function'?cb=>self.requestAnimationFrame(cb):cb=>setTimeout(()=>cb(performance.now()),1000/60);
 const CAF=typeof self.cancelAnimationFrame==='function'?id=>self.cancelAnimationFrame(id):id=>clearTimeout(id);
 const SPR=new Map();
 function spr(color){
  let c=SPR.get(color);if(c)return c;
  c=new OffscreenCanvas(240,240);const z=c.getContext('2d'),g=z.createRadialGradient(120,120,0,120,120,120);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');z.fillStyle=g;z.fillRect(0,0,240,240);
  if(SPR.size>12)SPR.clear();SPR.set(color,c);return c;
 }
 function seed(force){
  if(!ST.w||!ST.h)return;
  const rand=Math.random,n=Math.min(f.type==='warp'?170:50,Math.round(f.pw*(ST.w<700?2:4)*(f.type==='star'||f.type==='rain'?1.3:f.type==='warp'?3.4:1)));
  const make=()=>({x:rand()*ST.w,y:rand()*ST.h,r:rand()*2.5+1.5,v:rand()*.6+.4,p:rand()*6.283,c:Math.floor(rand()*3),d:Math.floor(rand()*10),digitTime:rand()*2});
  if(force||seedType!==f.type||!ST.ps.length){ST.ps=Array.from({length:n},make);seedType=f.type;return}
  while(ST.ps.length<n)ST.ps.push(make());
  if(ST.ps.length>n)ST.ps.length=n;
 }
 function size(w,h,dd){
  if(!x)return;
  const ow=ST.w,oh=ST.h;
  if(ow>0&&oh>0&&(ow!==w||oh!==h)){const sx=w/ow,sy=h/oh;ST.ps.forEach(p=>{p.x*=sx;p.y*=sy})}
  ST.w=w;ST.h=h;d=dd;
  const cw=Math.round(w*dd),ch=Math.round(h*dd);
  if(x.canvas.width!==cw)x.canvas.width=cw;if(x.canvas.height!==ch)x.canvas.height=ch;
  x.setTransform(dd,0,0,dd,0,0);
  if(f.on&&!ST.ps.length)seed(true);
 }
 function loop(now){
  raf=0;if(!x)return;
  if(!run||(!f.on&&!BP.length)){x.clearRect(0,0,ST.w,ST.h);if(!run)BP.length=0;return}
  if(mode==='save'&&!BP.length&&now-lastDraw<1000/45-1){raf=RAF(loop);return}
  lastDraw=now;
  const dt=Math.min(.04,Math.max(0,(now-l)/1000));l=now;
  FX53_DRAW(x,ST,f,cols,dt,spr);x.globalAlpha=1;
  if(BP.length)back(dt);
  raf=RAF(loop);
 }
 /* v53dl: rastro/poeira do mouse ("camada de trás") também aqui: a página só manda as partículas novas.
    Antes havia um 2º canvas de tela cheia (#fxB53) desenhado pela página a cada quadro enquanto o mouse andava. */
 const BP=[],BSP=new Map();
 function back(dt){
  for(let i=BP.length-1;i>=0;i--){
   const p=BP[i];p.t+=dt;
   if(p.t>=p.life){BP[i]=BP[BP.length-1];BP.pop();continue}
   p.vx*=Math.pow(p.drag,dt*60);p.vy=p.vy*Math.pow(p.drag,dt*60)+p.g*dt;
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
  }
  let blend='';
  for(const p of BP){
   const img=BSP.get(p.si);if(!img)continue;
   const k=p.t/p.life,a=p.a*(k<p.fin?k/p.fin:1)*(1-Math.pow(k,1.6)),sz=p.size*(p.shrink?1-k*.75:1);
   if(a<=.003||sz<=.15)continue;
   const want=p.add?'lighter':'source-over';if(want!==blend){x.globalCompositeOperation=want;blend=want}
   const rot=p.shape==='spark'?Math.atan2(p.vy,p.vx):p.rot,sc=sz/(p.bloom?11:20)*(p.shape==='spark'?1.2:1);
   const cos=Math.cos(rot)*sc,sin=Math.sin(rot)*sc;
   x.globalAlpha=Math.min(1,a);
   x.setTransform(cos*d,sin*d,-sin*d,cos*d,p.x*d,p.y*d);
   x.drawImage(img,-32,-32);
  }
  x.globalCompositeOperation='source-over';x.globalAlpha=1;x.setTransform(d,0,0,d,0,0);
 }
 self.onmessage=e=>{
  const m=e.data||{};
  if(m.cv){x=m.cv.getContext('2d',{alpha:true})}
  if(m.w)size(m.w,m.h,m.d||1);
  if(m.f){const typeChanged=seedType!==m.f.type;f=m.f;if(m.cols&&m.cols.length)cols=m.cols;if(m.mode)mode=m.mode;if(f.on)seed(typeChanged);else if(x)x.clearRect(0,0,ST.w,ST.h)}
  if(m.spr)for(const [k,b] of m.spr)BSP.set(k,b);
  if(m.bp){for(const p of m.bp){if(BP.length>=260)BP.shift();BP.push(p)}}
  if(m.bclear)BP.length=0;
  if('run' in m){run=!!m.run;if(!run){if(raf){CAF(raf);raf=0}BP.length=0}}
  if(!raf&&run&&(f.on||BP.length)&&x){l=performance.now();raf=RAF(loop)}
  else if(!run&&x&&m.clear)x.clearRect(0,0,ST.w,ST.h);
 };
})()}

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
  if(layer===back&&sink){const a=[];for(let i=0;i<n;i++)a.push(make(o,i+(o.offset||0),pal));sink(a);return}
  for(let i=0;i<n;i++){if(layer.ps.length>=MAX[o.layer==='back'?'back':'front'])layer.ps.shift();layer.ps.push(make(o,i+(o.offset||0),pal))}
  if(layer===front)kick();else if(typeof fxKick==='function')fxKick();
 }
 const backCount=()=>back.ps.length;
 /* v53dl: com o fundo no worker, a camada de trás vai para lá (sink recebe as partículas novas). */
 let sink=null;const setSink=fn=>{sink=typeof fn==='function'?fn:null;if(sink)back.ps.length=0};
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
 return {SHAPES,CMODES,BLENDS,KEYS,STR,init,emit,trail,click,confetti,burstRect,drawBack,backCount,setSink,preview,cfg,clear:()=>{front.ps.length=0;back.ps.length=0;if(sink)sink(null)}};
})();
