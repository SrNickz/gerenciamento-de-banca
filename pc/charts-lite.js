/* Gráficos locais leves (sem CDN, funcionam offline).
   API compatível com o que o projeto usa: new Chart(canvas,{type,data,options}), .update(), .destroy().
   v4 — correções e polimento:
   • ResizeObserver: o canvas é redesenhado sempre que o QUADRO muda de tamanho (adicionar/excluir quadros,
     arrastar o layout, recolher menu). Antes só reagia ao resize da janela e ficava esticado/borrado.
   • Escala "bonita" (0, 250, 500…) e estado vazio quando não há valores (acabou o eixo -0,1 / 0,2 / 0,5).
   • Cores lidas do tema a cada desenho (tema claro/escuro sem recarregar), linhas suaves, tracejado,
     pontos configuráveis, cursor guia no hover, tooltip com fade.
   • Entrada com a mesma "mola" dos quadradinhos (leve overshoot) e respeito a prefers-reduced-motion
     e ao interruptor de animações do site. */
(function(){
 'use strict';
 const instances=new WeakMap();
 const palette=['#7e57c2','#2ecc71','#00acc1','#ff9800','#e53935','#42a5f5','#fbc02d'];
 const isNum=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(+v);
 const css=(cs,key,def)=>(cs.getPropertyValue(key)||'').trim()||def;
 const fmtCache=new Map();
 function fmt(n,maxDigits=1){
  const big=Math.abs(n)>99999;
  const k=(big?'c':'s')+maxDigits;
  let f=fmtCache.get(k);
  if(!f){f=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:maxDigits,notation:big?'compact':'standard'});fmtCache.set(k,f)}
  return f.format(n);
 }
 // Escala com passos "redondos" (1, 2, 2.5, 5 × 10^n) que sempre inclui o zero quando os dados o cruzam.
 function niceScale(lo,hi,ticks=4){
  if(!(hi>lo)){const a=Math.abs(lo)||1;lo-=a*.5;hi+=a*.5}
  const rough=(hi-lo)/ticks,mag=Math.pow(10,Math.floor(Math.log10(rough))),f=rough/mag;
  const step=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*mag;
  return {min:Math.floor(lo/step+1e-9)*step,max:Math.ceil(hi/step-1e-9)*step,step};
 }
 const digitsFor=step=>step>=1?0:Math.min(3,Math.ceil(-Math.log10(step)));
 // "Mola" suave: chega um pouco além do alvo e assenta (mesma sensação do jelly dos quadradinhos).
 const springOut=t=>{const c1=1.15,c3=c1+1,u=t-1;return 1+c3*u*u*u+c1*u*u};
 const easeOut=t=>1-Math.pow(1-t,3);
 const roundRectPath=(c,x,y,w,h,r)=>{
  r=Math.max(0,Math.min(r,w/2,h/2));
  if(c.roundRect){c.roundRect(x,y,w,h,r);return}
  c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
 };
 // Curva monotônica (Fritsch–Carlson): suave, sem "ondas" que ultrapassem os dados.
 function tracePath(c,pts,smooth){
  if(!pts.length)return;
  c.moveTo(pts[0].x,pts[0].y);
  if(!smooth||pts.length<3){for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);return}
  const n=pts.length,dx=[],m=[],t=new Array(n);
  for(let i=0;i<n-1;i++){dx[i]=pts[i+1].x-pts[i].x||1e-6;m[i]=(pts[i+1].y-pts[i].y)/dx[i]}
  t[0]=m[0];t[n-1]=m[n-2];
  for(let i=1;i<n-1;i++)t[i]=m[i-1]*m[i]<=0?0:(m[i-1]+m[i])/2;
  for(let i=0;i<n-1;i++){
   if(m[i]===0){t[i]=t[i+1]=0;continue}
   const a=t[i]/m[i],b=t[i+1]/m[i],s=a*a+b*b;
   if(s>9){const k=3/Math.sqrt(s);t[i]=k*a*m[i];t[i+1]=k*b*m[i]}
  }
  for(let i=0;i<n-1;i++){const h=dx[i]/3;c.bezierCurveTo(pts[i].x+h,pts[i].y+t[i]*h,pts[i+1].x-h,pts[i+1].y-t[i+1]*h,pts[i+1].x,pts[i+1].y)}
 }


 /* Cores: clarear/escurecer qualquer cor CSS (hex, rgb ou nome) para as faces do 3D. */
 const COLOR_CACHE=new Map();let colorCtx=null;
 function rgbOf(col){
  if(COLOR_CACHE.has(col))return COLOR_CACHE.get(col);
  if(!colorCtx){const c=document.createElement('canvas');c.width=c.height=1;colorCtx=c.getContext('2d',{willReadFrequently:true})}
  colorCtx.clearRect(0,0,1,1);colorCtx.fillStyle='#000';colorCtx.fillStyle=col;colorCtx.fillRect(0,0,1,1);
  const d=colorCtx.getImageData(0,0,1,1).data,v=[d[0],d[1],d[2]];
  if(COLOR_CACHE.size>400)COLOR_CACHE.clear();COLOR_CACHE.set(col,v);return v;
 }
 /* v53aa: as cores padrão (verde/vermelho) seguem as cores de ganho/perda do tema; cores escolhidas à mão ficam */
 let TC_T=0,TC_W='',TC_L='',TC_O='',TC_M='',TC_D='',TC_P='',TC_X={};
 /* v53at: as cores fixas antigas dos gráficos (verde, verde-limão, laranja, cinza, vermelho, paleta dos jogos)
    passam a sair das cores do tema, para não ficarem "desconexas" (ex.: laranja/limão num tema neon) */
 const hx=v=>'#'+v.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
 const blend=(a,b,t)=>{const A=rgbOf(a),B=rgbOf(b);return hx(A.map((v,i)=>v+(B[i]-v)*t))};
 function themeCol(col){const k=String(col||'').toLowerCase().trim();const now=performance.now();
  if(now-TC_T>800){const cs=getComputedStyle(document.documentElement),g=n=>(cs.getPropertyValue(n)||'').trim();TC_W=g('--win');TC_L=g('--loss');TC_O=g('--ok').toLowerCase();TC_M=g('--mut');TC_D=g('--date');TC_P=g('--pn')||'#111';TC_T=now;TC_X={}}
  if(!TC_W)return col;
  if(k==='#2ecc71'||k==='#4caf50'||k==='#26a69a'||(TC_O&&k===TC_O))return TC_W;
  if((k==='#ef5350'||k==='#e53935'||k==='#f44336'||k==='#c62828')&&TC_L)return TC_L;
  if(TC_X[k])return TC_X[k];let r=null;
  try{if(k==='#8bc34a')r=blend(TC_W,TC_P,.42);else if(k==='#ff9800'||k==='#ffa726'||k==='#f39c12')r=blend(TC_L||'#e53935','#ffffff',.28);else if(k==='#9e9e9e')r=TC_M||null;
   else{const pal=['#00bcd4','#ab47bc','#66bb6a','#42a5f5','#7e57c2','#26c6da','#5c6bc0','#ffca28'];const i=pal.indexOf(k);if(i>=0){const base=[TC_W,TC_D||'#ffb74d',blend(TC_W,'#ffffff',.35),blend(TC_D||'#ffb74d',TC_L||'#e53935',.5),blend(TC_W,TC_P,.4),blend(TC_D||'#ffb74d','#ffffff',.3),blend(TC_W,TC_D||'#ffb74d',.5),TC_M];r=base[i]}}}catch(e){}
  TC_X[k]=r||col;return TC_X[k]}
 /* v53cn: legenda da pizza — só fatias com valor; nome quebra em até 2 linhas em vez de virar "Lucro a…" */
 function pieLegend(c,th,labels,vals,colOf,tx,w,h,fmt,font){const lg=labels.map((l,i)=>({l:String(l),i})).filter(o=>vals[o.i]);let y=18;
  for(const {l,i} of lg){c.font=font;c.textAlign='left';const vt=fmt(vals[i]),room=Math.max(30,w-tx-20);const words=l.split(' '),lines=[''];
   for(const wd of words){const t=lines[lines.length-1]?lines[lines.length-1]+' '+wd:wd;if(c.measureText(t).width<=room||!lines[lines.length-1])lines[lines.length-1]=t;else if(lines.length<2)lines.push(wd);else{lines[1]+=' '+wd}}
   lines.forEach((t,k)=>{if(c.measureText(t).width>room){while(t.length>2&&c.measureText(t+'…').width>room)t=t.slice(0,-1);lines[k]=t.trimEnd()+'…'}});
   const need=lines.length*13+16;if(y+need-6>h)break;
   c.fillStyle=colOf(i);c.beginPath();roundRectPath(c,tx,y,9,9,2.5);c.fill();
   c.fillStyle=th.text;lines.forEach((t,k)=>c.fillText(t,tx+14,y+8+k*13));
   c.save();c.globalAlpha=.7;c.fillText(vt,tx+14,y+8+lines.length*13);c.restore();y+=need}}
 /* v53cr: tom proporcional — com dataset.tone, a cor de cada barra fica mais forte quanto maior a alta/queda
    (|valor| / maior |valor|; usa dataset.toneVals se houver) e mais apagada nas variações pequenas */
 function toneOf(s,i,tc){if(!s||!s.tone)return tc;const a=s.toneVals||s.data;if(s._tA!==a){s._tA=a;s._tM=Math.max(0,...a.map(v=>Math.abs(+v||0)))}
  const t=s._tM?Math.min(1,Math.abs(+a[i]||0)/s._tM):1;
  /* v53cs: além da força, muda o TOM: variação pequena puxa para o âmbar (verde→verde-amarelado, vermelho→laranja),
     variação grande fica no tom cheio, mais saturado e um pouco mais claro; transparência leve (no máx. 30% de fundo) */
  try{const [r,g,b]=rgbOf(tc).map(x=>x/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,sa=0;
   if(d){sa=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}
   let dh=((48-h+540)%360)-180;const u=1-t;h=(h+dh*u*.42+360)%360;sa=Math.min(1,sa*(.82+.3*t));const L=Math.min(.82,Math.max(.12,l+(t-.5)*.1));
   const C=(1-Math.abs(2*L-1))*sa,X=C*(1-Math.abs((h/60)%2-1)),m=L-C/2,[R,G,B]=h<60?[C,X,0]:h<120?[X,C,0]:h<180?[0,C,X]:h<240?[0,X,C]:h<300?[X,0,C]:[C,0,X];
   const out=hx([R+m,G+m,B+m].map(v=>v*255));return u>.001?blend(out,TC_P||'#14181f',u*.3):out}catch(e){return tc}}
 function shade(col,k,a=1){const [r,g,b]=rgbOf(col),f=v=>Math.round(k>=0?v+(255-v)*k:v*(1+k));return `rgba(${f(r)},${f(g)},${f(b)},${a})`}
 /* ===== v53ab — G3: barras 3D de verdade (WebGL), com cantos arredondados, luz, brilho e reflexo como o dado.
    Um único contexto WebGL é compartilhado por todos os gráficos: cada gráfico desenha suas barras nele e copia a
    imagem para o próprio canvas. Sem WebGL (ou só por software) os gráficos usam o desenho anterior. ===== */
 const G3=(()=>{let cv=null,gl=null,pr=null,U={},buf=null,ibuf=null,count=0,ok=null;
  const VS=`attribute vec3 p;uniform vec3 C,H;uniform float R;uniform vec2 Uv,Sz;uniform float Zm;varying vec3 vN,vW;
   void main(){vec3 ph=p*H;vec3 inn=max(H-vec3(R),vec3(0.));vec3 q=clamp(ph,-inn,inn);vec3 d=ph-q;float l=length(d);vec3 n=l>1e-4?d/l:vec3(0.,0.,-1.);
    vec3 w=C+q+n*R;vN=n;vW=w;vec2 s=vec2(w.x+w.z*Uv.x,w.y+w.z*Uv.y);gl_Position=vec4(s.x/Sz.x*2.-1.,1.-s.y/Sz.y*2.,clamp(w.z/Zm,0.,1.)*2.-1.,1.);}`;
  const FS=`precision highp float;varying vec3 vN,vW;uniform vec3 base,bg;uniform float alpha,focus,gloss,tipY,baseY;uniform vec2 Uv;
   vec3 env(vec3 d){float up=clamp(-d.y*.9+.25,0.,1.);vec3 sky=vec3(.34,.38,.44)*up;
    float box=exp(-((d.x+.45)*(d.x+.45)*9.+(-d.y-.75)*(-d.y-.75)*7.+(-d.z-.2)*(-d.z-.2)*3.))*2.2;return sky+vec3(box)+vec3(.05,.06,.08)*clamp(d.y+.2,0.,1.);}
   void main(){vec3 N=normalize(vN);vec3 V=normalize(vec3(Uv.x,Uv.y,-1.));vec3 L1=normalize(vec3(-.5,-.85,-.55)),L2=normalize(vec3(.8,-.25,-.3));
    float d1=clamp((dot(N,L1)+.3)/1.3,0.,1.),d2=clamp((dot(N,L2)+.3)/1.3,0.,1.);float diff=d1*1.0+d2*.3+.2+clamp(-N.y,0.,1.)*.12;
    float pw=2./(.3*.3);float sp=(pow(clamp(dot(N,normalize(L1+V)),0.,1.),pw)*1.3+pow(clamp(dot(N,normalize(L2+V)),0.,1.),pw)*.4)*(pw+8.)/60.;
    float ndv=clamp(dot(N,V),0.,1.);float edge=smoothstep(.05,.6,ndv);float fr=.05+.95*pow(1.-ndv,5.);vec3 rf=env(reflect(-V,N));
    vec3 col=base*diff+sp*.8*gloss+rf*fr*.45*edge*gloss+vec3(pow(clamp(dot(N,normalize(L1+V)),0.,1.),70.)*.6*gloss*edge);
    col+=base*.35*focus;float ft=clamp((vW.y-tipY)/(baseY-tipY+.0001),0.,1.);col=mix(col,bg,ft*ft*0.);col=max(col,0.);col=col/(1.+col*.18);col=pow(col,vec3(1./2.2));gl_FragColor=vec4(col*alpha,alpha);}`;
  function mesh(n){const P=[],I=[];const faces=[[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,0,0],[-1,0,0]];
   const g=k=>{const t=k/n*2-1;return Math.sign(t)*Math.pow(Math.abs(t),.6)};
   faces.forEach(nr=>{const a1=[nr[1],nr[2],nr[0]],a2=[nr[1]*a1[2]-nr[2]*a1[1],nr[2]*a1[0]-nr[0]*a1[2],nr[0]*a1[1]-nr[1]*a1[0]];const b=P.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const u=g(i),v=g(j);P.push(...[0,1,2].map(k=>nr[k]+a1[k]*u+a2[k]*v))}
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=b+i*(n+1)+j,c=a+n+1;I.push(a,c,a+1,a+1,c,c+1)}});return{P,I}}
  function init(){if(ok!==null)return ok;try{cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:false});if(!gl)throw 0;
   const dbg=gl.getExtension('WEBGL_debug_renderer_info');const rn=dbg?String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)):'';if(!window.__gl53force&&/SwiftShader|Basic Render|llvmpipe|software/i.test(rn))throw 0;
   const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
   pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw 0;gl.useProgram(pr);
   ['C','H','R','Uv','Sz','Zm','base','alpha','focus','gloss','bg','tipY','baseY'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));U.p=gl.getAttribLocation(pr,'p');
   const m=mesh(10);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.P),gl.STATIC_DRAW);
   ibuf=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibuf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.I),gl.STATIC_DRAW);count=m.I.length;
   cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});ok=true}catch(e){ok=false;gl=null}return ok}
  const lin=c=>{const [r,g,b]=rgbOf(c);return [r,g,b].map(v=>Math.pow(v/255,2.2))};
  /* bars: {x0,x1,y0,y1,z0,z1,col,alpha,focus}; tudo em px CSS do gráfico; ux,uy = direção da profundidade na tela */
  function render(ctx,w,h,bars,ux,uy,dpr){if(!bars.length||!init())return false;const bgc=(getComputedStyle(document.documentElement).getPropertyValue('--pn')||'#1b2230').trim()||'#1b2230';
   const W=Math.round(w*dpr),Hh=Math.round(h*dpr);if(cv.width!==W||cv.height!==Hh){cv.width=W;cv.height=Hh}
   gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(U.p);gl.vertexAttribPointer(U.p,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibuf);
   const zm=Math.max(1,...bars.map(b=>b.z1))+2;gl.uniform2f(U.Uv,ux,uy);gl.uniform2f(U.Sz,w,h);gl.uniform1f(U.Zm,zm);
   bars.forEach(b=>{const hx=Math.max(.5,(b.x1-b.x0)/2),hy=Math.max(.5,(b.y1-b.y0)/2),hz=Math.max(.5,(b.z1-b.z0)/2);
    gl.uniform3f(U.C,(b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2);gl.uniform3f(U.H,hx,hy,hz);gl.uniform1f(U.R,Math.min(b.r??4,hx,hy,hz));
    gl.uniform3fv(U.base,lin(b.col));gl.uniform3fv(U.bg,lin(bgc));gl.uniform1f(U.tipY,b.tip??b.y0);gl.uniform1f(U.baseY,b.base??b.y1);gl.uniform1f(U.alpha,b.alpha??1);gl.uniform1f(U.focus,b.focus||0);gl.uniform1f(U.gloss,b.gloss??0);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)});
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cv,0,0);ctx.restore();return true}
  return{render,ok:()=>init()}})();
 /* v53ae: prisma no estilo do mapa anual de Relatórios (usado em todos os gráficos 3D) */
 function prism(c,x0,x1,yt,yb,bx,by,col){const w=x1-x0,h=Math.max(1.5,yb-yt);
  const sxp=bx>=0?x1:x0;c.fillStyle=shade(col,-.4);c.beginPath();c.moveTo(sxp,yt);c.lineTo(sxp+bx,yt+by);c.lineTo(sxp+bx,yt+h+by);c.lineTo(sxp,yt+h);c.closePath();c.fill();
  const g=c.createLinearGradient(0,yt,0,yt+h);g.addColorStop(0,shade(col,.12));g.addColorStop(1,shade(col,-.15));c.fillStyle=g;c.fillRect(x0,yt,w,h);
  c.fillStyle=shade(col,.32);c.beginPath();c.moveTo(x0,yt);c.lineTo(x1,yt);c.lineTo(x1+bx,yt+by);c.lineTo(x0+bx,yt+by);c.closePath();c.fill()}
 /* Pontos densos da mesma curva monotônica usada no 2D (para fitas 3D). */
 function densePoints(pts,smooth){
  if(!smooth||pts.length<3)return pts.slice();
  const n=pts.length,dx=[],m=[],t=new Array(n),out=[];
  for(let i=0;i<n-1;i++){dx[i]=pts[i+1].x-pts[i].x||1e-6;m[i]=(pts[i+1].y-pts[i].y)/dx[i]}
  t[0]=m[0];t[n-1]=m[n-2];
  for(let i=1;i<n-1;i++)t[i]=m[i-1]*m[i]<=0?0:(m[i-1]+m[i])/2;
  for(let i=0;i<n-1;i++){if(m[i]===0){t[i]=t[i+1]=0;continue}const a=t[i]/m[i],b=t[i+1]/m[i],q=a*a+b*b;if(q>9){const k=3/Math.sqrt(q);t[i]=k*a*m[i];t[i+1]=k*b*m[i]}}
  for(let i=0;i<n-1;i++){
   const steps=Math.max(2,Math.min(10,Math.round(dx[i]/7)));
   for(let j=0;j<steps;j++){const u=j/steps,h=dx[i],u2=u*u,u3=u2*u;
    const y=(2*u3-3*u2+1)*pts[i].y+(u3-2*u2+u)*h*t[i]+(-2*u3+3*u2)*pts[i+1].y+(u3-u2)*h*t[i+1];
    out.push({x:pts[i].x+u*h,y,i:pts[i].i,v:pts[i].v})}
  }
  out.push(pts[n-1]);return out;
 }
 /* Rotação contínua opcional das pizzas 3D (um único relógio para todos os gráficos). */
 const SPIN=new Set();let spinRaf=0,spinLast=0;
 function spinTick(now){
  spinRaf=0;if(!SPIN.size)return;
  const dt=Math.min(.05,(now-(spinLast||now))/1000);spinLast=now;
  for(const ch of SPIN){
   if(ch.destroyed||!ch.canvas?.isConnected){SPIN.delete(ch);continue}
   if(document.hidden||ch._drag||ch._raf||ch.canvas.closest('[hidden]'))continue;
   const r=ch.canvas.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;
   ch._rot=(ch._rot??0)+dt*.35;ch._paint(1);
  }
  spinRaf=requestAnimationFrame(spinTick);
 }
 const spinKick=()=>{if(!spinRaf&&SPIN.size){spinLast=0;spinRaf=requestAnimationFrame(spinTick)}};

 class Chart{
  static defaults={color:'#9a9a9a',borderColor:'#2f2f2f'};
  /* O site pode ligar o gráfico às suas preferências: Chart.motion={on:()=>bool,speed:()=>1..10}. */
  static motion=null;
  /* Modo 3D opcional: Chart.view3d=()=>({on,depth:1..10,tilt:1..10,angle:graus,spin:bool}). Desligado = 2D. */
  static view3d=null;
  static getChart(el){return instances.get(el)||undefined}
  /* Redesenha os gráficos que receberam dados enquanto a aba estava congelada/oculta. */
  static refreshIn(root){(root||document).querySelectorAll('canvas').forEach(cv=>{const c=instances.get(cv);if(c&&(c._stale||!c._sig))c.update()})}
  constructor(canvas,config){
   this.canvas=typeof canvas==='string'?document.querySelector(canvas):canvas;
   if(!this.canvas||!this.canvas.getContext)return;
   this.ctx=this.canvas.getContext('2d');
   this.type=config.type||'line';
   this.data=config.data||{labels:[],datasets:[]};
   this.options=config.options||{};
   this._hover=null;
   this._drag=null;this._rot=null;this._ang=null;this._elev=null;
   this._onMove=e=>{if(this._dragMove(e))return;this._pointer(e)};
   this._onDown=e=>{if(this._dragStart(e))return;this._pointer(e)};
   this._onUp=e=>this._dragEnd(e);
   this._onDbl=()=>{if(!this._is3d())return;this._rot=this._ang=this._elev=null;this._paint(1)};
   this._onLeave=()=>this._leave();
   this.canvas.addEventListener('pointermove',this._onMove,{passive:true});
   this.canvas.addEventListener('pointerdown',this._onDown,{passive:true});
   this.canvas.addEventListener('pointerup',this._onUp,{passive:true});
   this.canvas.addEventListener('pointercancel',this._onUp,{passive:true});
   this.canvas.addEventListener('dblclick',this._onDbl);
   this.canvas.addEventListener('pointerleave',this._onLeave,{passive:true});
   // Observa o CONTÊINER: qualquer mudança de largura/altura redesenha o canvas na resolução certa.
   if(typeof ResizeObserver==='function'){
    this._ro=new ResizeObserver(()=>this._queueResize());
    if(this.canvas.parentElement)this._ro.observe(this.canvas.parentElement);
   }
   instances.set(this.canvas,this);this.update();
  }
  destroy(){
   if(this._raf){cancelAnimationFrame(this._raf);this._raf=0}
   if(this._rsRaf){cancelAnimationFrame(this._rsRaf);this._rsRaf=0}
   if(this._ro){this._ro.disconnect();this._ro=null}
   this._removeTip();
   if(this.canvas){
    this.canvas.removeEventListener('pointermove',this._onMove);
    this.canvas.removeEventListener('pointerdown',this._onDown);
    this.canvas.removeEventListener('pointerup',this._onUp);
    this.canvas.removeEventListener('pointercancel',this._onUp);
    this.canvas.removeEventListener('dblclick',this._onDbl);
    this.canvas.removeEventListener('pointerleave',this._onLeave);
    SPIN.delete(this);
    instances.delete(this.canvas);
   }
   this.destroyed=true;
  }
  reset(){}
  _queueResize(){
   if(this._rsRaf||this.destroyed)return;
   this._rsRaf=requestAnimationFrame(()=>{
    this._rsRaf=0;
    if(this.destroyed||!this.canvas?.isConnected)return;
    if(!this._sig){this.update();return}          // estava oculto: primeira exibição
    if(this._raf)return;                           // a animação em curso já se ajusta a cada quadro
    if(this.resize())this._paint(1);
   });
  }
  resize(){
   if(!this.canvas?.isConnected)return false;
   const box=this.canvas.parentElement;
   // clientWidth/clientHeight ignoram escala/rotação temporárias (animações 3D e FLIP).
   if(!box||this.canvas.closest('section[hidden],[hidden]'))return false;
   const w=Math.floor(box.clientWidth),h=Math.floor(box.clientHeight);
   if(w<30||h<30)return false;
   const d=Math.min(3,Math.max(1,window.devicePixelRatio||1));
   const bw=Math.round(w*d),bh=Math.round(h*d);
   if(this.canvas.width!==bw||this.canvas.height!==bh){this.canvas.width=bw;this.canvas.height=bh}
   if(this.canvas.style.width!=='100%')this.canvas.style.width='100%';
   if(this.canvas.style.height!=='100%')this.canvas.style.height='100%';
   this.ctx.setTransform(d,0,0,d,0,0);this.w=w;this.h=h;return true;
  }
  _signature(){try{return this.type+'|'+JSON.stringify([this.data.labels,(this.data.datasets||[]).map(s=>s&&s.data)])}catch(_){return ''}}
  _motionOn(){
   if(document.documentElement.dataset.anim==='off')return false;
   if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
   try{if(Chart.motion?.on&&!Chart.motion.on())return false}catch(_){}
   return true;
  }
  _speed(){try{const s=Chart.motion?.speed?.();return Math.max(1,Math.min(10,+s||5))}catch(_){return 5}}
  _dsList(){return this._viewDS||this.data.datasets||[]}
  _actualArrays(){return (this.data.datasets||[]).map(s=>Array.isArray(s?.data)?s.data.slice():[])}
  _theme(){
   const cs=getComputedStyle(document.documentElement);
   return {text:css(cs,'--mut',Chart.defaults.color),grid:css(cs,'--ln','#303030'),panel:css(cs,'--pn','#1b1b1b'),ink:css(cs,'--tx','#eee')};
  }
  _paint(k){
   if(!this.ctx||!this.w)return;
   const {ctx:c,w,h}=this;c.clearRect(0,0,w,h);
   this._th=this._theme();
   const pie=this.type==='pie'||this.type==='doughnut';
   const from=this._from;
   this._animating=!(k>=1||!this._motionOn());
   if(k>=1||!this._motionOn()){this._viewDS=null;this._sweep=1;this._shown=this._actualArrays()}
   else{
    const real=this.data.datasets||[],shown=[];
    if(pie&&!from){this._viewDS=null;this._sweep=Math.max(.02,Math.min(1,k));this._shown=this._actualArrays()}
    else{
     this._sweep=1;
     this._viewDS=real.map((s,si)=>{
      if(!s||!Array.isArray(s.data))return s;
      const data=s.data.map((v,i)=>{
       if(!isNum(v))return v;
       const p=from?.[si]?.[i],pv=isNum(p)?+p:0;
       return pv+(+v-pv)*k;
      });
      shown[si]=data;return {...s,data};
     });
     this._shown=shown;
    }
   }
   const v3=this._is3d();
   if(this.canvas.style.touchAction!==(v3?'pan-y':''))this.canvas.style.touchAction=v3?'pan-y':'';
   this.canvas.classList.toggle('chart-3d',v3);
   if(v3&&this._v3.spin&&pie){SPIN.add(this);spinKick()}else SPIN.delete(this);
   /* v53ab: ao ligar/desligar o 3D, as barras nascem de novo a partir da linha do zero (crescem para cima e para baixo) */
   if(this._was3d!==undefined&&this._was3d!==v3&&!this._regrowQ){this._regrowQ=1;requestAnimationFrame(()=>{this._regrowQ=0;if(this.destroyed)return;this._sig=null;this._shown=null;this.update()})}
   if(this._was3d!==undefined&&this._was3d!==v3&&this._motionOn()){this._xf0=performance.now();this._xfTo=v3?1:0;if(v3)this._v3last=this._v3}
   this._was3d=v3;this._zk=1;if(v3)this._v3last=this._v3;
   /* v53ac: na troca, as duas versões se misturam por ~0,45 s (a nova aparece em fade, sem surgir do nada) */
   const xt=1; /* v53ae: sem fade na troca (as barras só crescem de novo) */
   if(xt<1&&this._v3last){const e=xt<.5?2*xt*xt:1-Math.pow(-2*xt+2,2)/2,w3=this._xfTo?e:1-e;
    const keep=this._v3;this._v3=this._v3last;const main=this.ctx,off=this._off||(this._off=document.createElement('canvas'));
    if(off.width!==this.canvas.width||off.height!==this.canvas.height){off.width=this.canvas.width;off.height=this.canvas.height}
    const oc=off.getContext('2d'),tr=main.getTransform();
    const layer=(fn,a)=>{if(a<=.01)return;oc.setTransform(1,0,0,1,0,0);oc.clearRect(0,0,off.width,off.height);oc.setTransform(tr);this.ctx=oc;try{fn()}finally{this.ctx=main}main.save();main.setTransform(1,0,0,1,0,0);main.globalAlpha=a;main.drawImage(off,0,0);main.restore()};
    layer(()=>pie?this.drawPie():this.drawCartesian(),1-w3);layer(()=>pie?this.drawPie3D():this.drawCartesian3D(),w3);this._v3=keep;
    if(!this._xfRaf&&!this._raf)this._xfRaf=requestAnimationFrame(()=>{this._xfRaf=0;if(!this.destroyed&&!this._raf)this._paint(1)});return}
   this._xf0=0;
   if(pie)(v3?this.drawPie3D():this.drawPie());else (v3?this.drawCartesian3D():this.drawCartesian());
  }
  /* ---------- 3D ---------- */
  _is3d(){
   if(this.options?.no3d)return false;
   let v=null;try{v=Chart.view3d?.()}catch(_){}
   this._v3=v&&v.on?{depth:Math.max(1,Math.min(10,+v.depth||5)),tilt:Math.max(1,Math.min(10,+v.tilt||5)),angle:+v.angle||40,spin:!!v.spin,shine:v.shine!==false}:null;
   return !!this._v3;
  }
  _dragStart(e){
   if(!this._is3d()||e.button>0)return false;
   this._drag={x:e.clientX,y:e.clientY,moved:false,ang:this._angle(),rot:this._rot??0,elev:this._elev??1,tilt:this._tiltK()};
   try{this.canvas.setPointerCapture(e.pointerId)}catch(_){}
   return false;
  }
  _dragMove(e){
   const d=this._drag;if(!d)return false;
   if(!(e.buttons&1)&&e.pointerType==='mouse'){this._drag=null;return false}
   const dx=e.clientX-d.x,dy=e.clientY-d.y;
   if(!d.moved&&Math.hypot(dx,dy)<4)return false;
   d.moved=true;this._removeTip();this._hover=null;
   if(this.type==='pie'||this.type==='doughnut'){
    this._rot=d.rot+dx*.012;
    this._tiltOverride=Math.max(.22,Math.min(.92,d.tilt+dy*.004));
   }else{
    this._ang=Math.max(22,Math.min(158,d.ang-dx*.35));
    this._elev=Math.max(.25,Math.min(1.6,d.elev-dy*.006));
   }
   if(!this._raf){if(this._dragRaf)return true;this._dragRaf=requestAnimationFrame(()=>{this._dragRaf=0;if(!this.destroyed)this._paint(1)})}
   return true;
  }
  _dragEnd(e){
   const d=this._drag;this._drag=null;
   try{this.canvas.releasePointerCapture(e.pointerId)}catch(_){}
   return !!d?.moved;
  }
  _angle(){return this._ang??Math.max(22,Math.min(158,90-(this._v3?.angle??40)))}
  _tiltK(){return this._tiltOverride??(.28+(this._v3?.tilt??5)*.05)}
  
  update(){
   if(this.destroyed)return;
   if(!this.resize()){this._stale=true;return}
   this._stale=false;
   const sig=this._signature(),changed=sig!==this._sig;
   if(this._raf&&!changed){this._paint(this._k||1);return}
   if(!changed||!this._motionOn()){
    if(this._raf){cancelAnimationFrame(this._raf);this._raf=0}
    this._sig=sig;this._k=1;this._paint(1);return;
   }
   // Dados novos: parte do que já estava visível (ou do zero na primeira criação).
   if(this._raf){cancelAnimationFrame(this._raf);this._raf=0}
   this._from=this._sig?(this._shown||this._actualArrays().map(a=>a.map(()=>0))):null;
   this._sig=sig;
   const first=!this._from,sp=this._speed(),scale=Math.sqrt(5/sp);
   const dur=Math.round((first?680:460)*scale),delay=first?80:0,t0=performance.now();
   this._k=0;this._paint(first?.02:0);
   const step=now=>{
    if(this.destroyed||!this.canvas?.isConnected||!this.canvas.getContext){this._raf=0;return}
    const t=Math.max(0,Math.min(1,(now-t0-delay)/dur));
    // Barras e pizza usam a mola; linhas usam uma saída suave (sem ultrapassar os dados).
    const e=this.type==='line'?easeOut(t):springOut(t);
    this._k=e;
    if(!this.resize()){this._raf=0;return}
    this._paint(t>=1?1:e);
    this._raf=t>=1?0:requestAnimationFrame(step);
    if(t>=1)this._from=null;
   };
   this._raf=requestAnimationFrame(step);
  }
  font(n=11){return `${n}px system-ui,"Segoe UI",Roboto,sans-serif`}
  line(x1,y1,x2,y2,color,width=1,dash){const c=this.ctx;c.beginPath();c.strokeStyle=color;c.lineWidth=width;if(dash)c.setLineDash(dash);c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();if(dash)c.setLineDash([])}
  drawEmpty(label=this.options?.emptyText||'Sem dados neste período'){
   const c=this.ctx,th=this._th||this._theme();c.save();c.fillStyle=th.text;c.globalAlpha=.8;c.font=this.font(12);c.textAlign='center';c.textBaseline='middle';c.fillText(label,this.w/2,this.h/2);c.restore();
   this._plot=null;this._pie=null;
  }
  legendRows(ds){
   const c=this.ctx;c.save();c.font=this.font(10);let x=12,rows=1;
   ds.slice(0,7).forEach((s,i)=>{const t=c.measureText((s.label||'Série '+(i+1)).slice(0,26)).width;if(x+t+24>this.w){x=12;rows++}x+=t+28});
   c.restore();return rows;
  }
  drawLegend(ds){
   const c=this.ctx,w=this.w,h=this.h,th=this._th,max=7;
   c.save();c.textAlign='left';c.font=this.font(10);
   let x=12,y=h-15-(this.legendRows(ds)-1)*15;
   ds.slice(0,max).forEach((s,i)=>{
    const name=(s.label||'Série '+(i+1)).slice(0,26);
    const txtW=c.measureText(name).width;
    if(x+txtW+24>w){x=12;y+=15}
    c.fillStyle=themeCol(Array.isArray(s.backgroundColor)?s.backgroundColor[0]:s.borderColor||s.backgroundColor||palette[i%palette.length]);
    c.beginPath();roundRectPath(c,x,y-8,8,8,2.5);c.fill();c.fillStyle=th.text;c.fillText(name,x+12,y);
    x+=txtW+28;
   });
   c.restore();
  }
  drawCartesian(){
   const c=this.ctx,w=this.w,h=this.h,th=this._th;
   const ds=this._dsList().filter(s=>Array.isArray(s?.data)),labels=this.data.labels||[];
   const len=Math.max(labels.length,...ds.map(s=>s.data.length),0);
   if(!len||!ds.length){this.drawEmpty();return}
   // A escala vem SEMPRE dos dados finais (não dos valores intermediários da animação): antes os eixos
   // recalculavam a cada quadro e o gráfico "esticava" e voltava ao iniciar.
   const values=(this._animating?this._actualArrays().flat():ds.flatMap(s=>s.data)).filter(isNum).map(Number);
   if(!values.length||values.every(v=>v===0)){this.drawEmpty();return}
   const isBar=this.type==='bar';
   const sc=niceScale(Math.min(0,...values),Math.max(0,...values),4);
   const {min,max,step}=sc,dg=digitsFor(step);
   c.save();c.font=this.font();
   const ticks=[];for(let v=min;v<=max+step*.001;v+=step)ticks.push(Math.abs(v)<step*1e-6?0:v);
   const tickTxt=ticks.map(v=>fmt(v,dg));
   const left=Math.max(34,Math.ceil(Math.max(...tickTxt.map(t=>c.measureText(t).width)))+16);
   const useLegend=this.options?.plugins?.legend?.display!==false&&ds.length>1;
   const top=12,right=14,bottom=useLegend?34+this.legendRows(ds)*15:31;
   const pw=Math.max(1,w-left-right),ph=Math.max(1,h-top-bottom);
   const sx=i=>isBar?left+(i+.5)*pw/len:left+(len===1?.5:i/(len-1))*pw;
   const sy=n=>top+(max-(this._animating?Math.max(min,Math.min(max,n)):n))/(max-min)*ph;
   // Grade e rótulos do eixo Y
   c.textAlign='right';c.textBaseline='middle';
   ticks.forEach((v,i)=>{
    const y=sy(v);
    this.line(left,y,w-right,y,th.grid,.75);
    c.fillStyle=th.text;c.fillText(tickTxt[i],left-8,y);
   });
   if(min<0&&max>0)this.line(left,sy(0),w-right,sy(0),th.text,1,[3,3]);
   // Rótulos do eixo X (sem sobrepor)
   c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle=th.text;
   const maxTicks=Math.max(2,Math.floor(pw/74)),skip=Math.max(1,Math.ceil(len/maxTicks));
   for(let i=0;i<len;i+=skip)c.fillText(String(labels[i]??'').slice(0,16),sx(i),h-bottom+16);
   const hv=this._hover&&this._hover.i<len?this._hover.i:null;
   if(isBar){
    const group=pw/len,bar=Math.min(30,group*.72/Math.max(1,ds.length));
    if(this._ha>.01&&this._hf)this._hf.forEach((fo,k)=>{if(fo<.01||k>=len)return;c.save();c.fillStyle=th.ink;c.globalAlpha=.06*fo*this._ha;c.beginPath();roundRectPath(c,left+k*group+2,top,group-4,ph,6);c.fill();c.restore()});
    ds.forEach((s,si)=>s.data.forEach((v,i)=>{
     if(!isNum(v))return;
     const x=left+i*group+group/2+(si-(ds.length-1)/2)*bar,y0=sy(0),yv=sy(Number(v)),hh=Math.max(1.5,Math.abs(y0-yv));
     const col=Array.isArray(s.backgroundColor)?s.backgroundColor[i%s.backgroundColor.length]:(s.backgroundColor||s.borderColor||palette[si%palette.length]);
     /* v53v: barra igual às dos quadros de Insights: cor do tema (ganho/perda), forte na ponta e esmaecida na base,
        ponta arredondada, brilho leve (mais forte com o mouse em cima) */
     const tc=toneOf(s,i,themeCol(col)),up=yv<=y0,bw=Math.max(2,Math.min(bar*.88,26)),bx=x-bw/2,by=Math.min(y0,yv),rr=Math.min(5,hh/2,bw/2);
     const g=c.createLinearGradient(0,yv,0,y0);g.addColorStop(0,shade(tc,.1,1));g.addColorStop(1,shade(tc,0,.42));
     const fo=this._hfOf(i),act=this._ha||0;c.save();c.globalAlpha=1-.22*act*(1-fo);c.shadowColor=shade(tc,0,.32+.38*fo*act);c.shadowBlur=7+9*fo*act;c.fillStyle=g;c.beginPath();
     if(c.roundRect)c.roundRect(bx,by,bw,hh,up?[rr,rr,2,2]:[2,2,rr,rr]);else roundRectPath(c,bx,by,bw,hh,rr);c.fill();c.restore();
    }));
    c.globalAlpha=1;
   }else{
    if(hv!==null)this.line(sx(hv),top,sx(hv),top+ph,th.text,1,[2,3]);
    const dotDefault=this.options?.elements?.point?.radius;
    ds.forEach((s,si)=>{
     /* v53cp: série com negColor pinta abaixo do zero com a 2ª cor (linha, área e pontos) */
     const col0=themeCol(s.borderColor||palette[si%palette.length]),ng=s.negColor&&s.data.some(v=>isNum(v)&&+v<0)?themeCol(s.negColor):null,yz=sy(0);
     (ng?[[col0,-9999,yz+9999],[ng,yz,99999]]:[[col0]]).forEach(([col,cy,chh])=>{if(ng){c.save();c.beginPath();c.rect(-9999,cy,99999,chh);c.clip()}
     // Quebra a linha nos valores ausentes (spanGaps ignora os buracos)
     const runs=[];let run=[];
     s.data.forEach((v,i)=>{if(!isNum(v)){if(!s.spanGaps&&!this.options?.spanGaps&&run.length){runs.push(run);run=[]}return}run.push({x:sx(i),y:sy(+v),i,v:+v})});
     if(run.length)runs.push(run);
     const smooth=(s.tension??0)>0;
     if(Number.isInteger(s.fillBetween)&&ds[s.fillBetween]){
      const o=ds[s.fillBetween],pts=s.data.map((v,i)=>isNum(v)&&isNum(o.data[i])?{x:sx(i),y:sy(+v),y2:sy(+o.data[i])}:null).filter(Boolean);
      if(pts.length>1){c.save();c.fillStyle=s.backgroundColor||col+'33';c.beginPath();pts.forEach((p,k)=>k?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));for(let k=pts.length-1;k>=0;k--)c.lineTo(pts[k].x,pts[k].y2);c.closePath();c.fill();c.restore()}
     }
     if(s.fill||(!s.hideLine&&!s.borderDash&&ds.length<=2&&!Number.isInteger(s.fillBetween))){
      runs.forEach(r=>{if(r.length<2)return;c.save();const g=c.createLinearGradient(0,top,0,top+ph);g.addColorStop(0,shade(col,0,s.fill?.33:.2));g.addColorStop(1,shade(col,0,0));c.fillStyle=g;c.beginPath();tracePath(c,r,smooth);{const yb=Math.max(top,Math.min(top+ph,sy(0)));c.lineTo(r[r.length-1].x,yb);c.lineTo(r[0].x,yb)}c.closePath();c.fill();c.restore()});
     }
     if(s.hideLine){/* só faixa */}else{c.save();c.strokeStyle=col;c.lineWidth=s.borderWidth??2.25;c.lineJoin='round';c.lineCap='round';if(s.borderDash)c.setLineDash(s.borderDash);c.shadowColor=shade(col,0,.6);c.shadowBlur=12;
     runs.forEach(r=>{if(r.length<2)return;c.beginPath();tracePath(c,r,smooth);c.stroke()});
     c.restore();}
     const rad=s.pointRadius??dotDefault??(len<=45?2.5:0);
     runs.forEach(r=>r.forEach(p=>{
      const isH=hv===p.i,single=len===1||r.length===1,rr=isH?rad+2.5:(single?Math.max(rad,4):rad);
      if(rr<=0)return;
      c.beginPath();c.fillStyle=col;c.arc(p.x,p.y,rr,0,Math.PI*2);c.fill();
      if(isH){c.strokeStyle=th.panel;c.lineWidth=1.5;c.stroke()}
     }));
     if(ng)c.restore()});
    });
   }
   if(useLegend)this.drawLegend(ds);
   c.restore();
   this._pie=null;
   this._plot={left,top,pw,ph,len,labels,ds:this.data.datasets||[],sx,sy,min,max,isBar};
  }
  drawPie(){
   const c=this.ctx,w=this.w,h=this.h,ds=this._dsList(),th=this._th;
   const vals=(ds[0]?.data||[]).map(x=>Math.abs(Number(x)||0)),sum=vals.reduce((a,b)=>a+b,0);
   if(!sum){this.drawEmpty();return}
   const labels=this.data.labels||[];
   const compact=w<340;
   const r=Math.max(16,Math.min(compact?w*.3:w*.21,h*.34)),cx=compact?w*.32:w*.34,cy=h*.46;
   const colors0=ds[0].backgroundColor||palette,colors=Array.isArray(colors0)?colors0.map(themeCol):themeCol(colors0);
   const hv=this._hover?.seg??null,act=this._ha||0;
   let start=-Math.PI/2;const segments=[];
   vals.forEach((v,i)=>{
    if(!v)return;
    const end=start+v/sum*Math.PI*2*(this._sweep??1);
    const mid=(start+end)/2,fo=this._hfOf(i)*act,pop=6*fo;
    c.beginPath();if(end-start>=Math.PI*2-1e-6)c.arc(cx,cy,r,0,Math.PI*2);else{c.moveTo(cx+Math.cos(mid)*pop,cy+Math.sin(mid)*pop);c.arc(cx+Math.cos(mid)*pop,cy+Math.sin(mid)*pop,r,start,end);c.closePath()}
    {const pc=Array.isArray(colors)?colors[i%colors.length]:colors,pg=c.createRadialGradient(cx,cy,r*.15,cx,cy,r);pg.addColorStop(0,shade(pc,.18,.95));pg.addColorStop(1,shade(pc,-.05,.7));c.save();c.globalAlpha=1-.35*act*(1-this._hfOf(i));c.shadowColor=shade(pc,0,.45);c.shadowBlur=8+8*fo;c.fillStyle=pg;c.fill();c.restore()}
    if(vals.filter(Boolean).length>1){c.strokeStyle=th.panel;c.lineWidth=1.5;c.stroke()}
    segments.push({i,start,end,v});start=end;
   });
   if(this.type==='doughnut'){c.beginPath();c.fillStyle=th.panel;c.arc(cx,cy,r*.55,0,Math.PI*2);c.fill()}
   const tx=Math.min(cx+r+16,w*.62);c.textBaseline='alphabetic';
   pieLegend(c,th,labels,vals,(i=>Array.isArray(colors)?colors[i%colors.length]:colors),tx,w,h,fmt,this.font(10.5));
   this._pie={cx,cy,r,k:1,a0:-Math.PI/2,segments,sum,labels,vals};this._plot=null;
  }

  /* ===== Cartesiano 3D: barras em prisma e linhas em fita, cada série na sua "faixa" de profundidade ===== */
  drawCartesian3D(){
   const c=this.ctx,w=this.w,h=this.h,th=this._th,v3=this._v3;
   const ds=this._dsList().filter(s=>Array.isArray(s?.data)),labels=this.data.labels||[];
   const len=Math.max(labels.length,...ds.map(s=>s.data.length),0);
   if(!len||!ds.length){this.drawEmpty();return}
   const values=(this._animating?this._actualArrays().flat():ds.flatMap(s=>s.data)).filter(isNum).map(Number);
   if(!values.length||values.every(v=>v===0)){this.drawEmpty();return}
   const isBar=this.type==='bar',lanes=ds.length;
   const ang=this._angle()*Math.PI/180,elev=this._elev??1;
   const zk=this._zk??1,ux=Math.cos(ang),uy=-Math.sin(ang)*.62*elev;           // direção da profundidade na tela
   const Z=Math.min(isBar?46+lanes*14:96,(isBar?10:12)+v3.depth*(isBar?2.6:2.4)+(lanes-1)*(isBar?10:16))*zk; // profundidade total (zk: transição 2D⇄3D)
   const sc=niceScale(Math.min(0,...values),Math.max(0,...values),4);
   const {min,max,step}=sc,dg=digitsFor(step);
   c.save();c.font=this.font();
   const ticks=[];for(let v=min;v<=max+step*.001;v+=step)ticks.push(Math.abs(v)<step*1e-6?0:v);
   const tickTxt=ticks.map(v=>fmt(v,dg));
   const labelW=Math.ceil(Math.max(...tickTxt.map(t=>c.measureText(t).width)))+16;
   const useLegend=this.options?.plugins?.legend?.display!==false&&ds.length>1;
   const offX=Z*ux,offY=Z*uy;
   const left=Math.max(34,labelW)+(offX<0?-offX:0),right=14+(offX>0?offX:0),top=12-Math.min(0,offY),bottom=useLegend?34+this.legendRows(ds)*15:31;
   const pw=Math.max(1,w-left-right),ph=Math.max(1,h-top-bottom);
   const sx=i=>isBar?left+(i+.5)*pw/len:left+(len===1?.5:i/(len-1))*pw;
   const sy=n=>top+(max-(this._animating?Math.max(min,Math.min(max,n)):n))/(max-min)*ph;
   const P=(x,y,z)=>[x+z*ux,y+z*uy];
   // Parede do fundo, piso e grade em perspectiva
   const y0=sy(0),yb=top+ph;
   c.save();
   const wall=c.createLinearGradient(0,top+offY,0,yb+offY);wall.addColorStop(0,shade(th.grid,.05,.05));wall.addColorStop(1,shade(th.grid,.08,.18));
   c.fillStyle=wall;c.beginPath();c.moveTo(...P(left,top,Z));c.lineTo(...P(left+pw,top,Z));c.lineTo(...P(left+pw,yb,Z));c.lineTo(...P(left,yb,Z));c.closePath();c.fill();
   c.fillStyle=shade(th.grid,0,.22);c.beginPath();c.moveTo(left,yb);c.lineTo(left+pw,yb);c.lineTo(...P(left+pw,yb,Z));c.lineTo(...P(left,yb,Z));c.closePath();c.fill();
   const sideX=offX>=0?left:left+pw;
   c.fillStyle=shade(th.grid,0,.12);c.beginPath();c.moveTo(sideX,top);c.lineTo(...P(sideX,top,Z));c.lineTo(...P(sideX,yb,Z));c.lineTo(sideX,yb);c.closePath();c.fill();
   c.restore();
   c.textAlign='right';c.textBaseline='middle';
   ticks.forEach((v,i)=>{
    const y=sy(v),[bx,by]=P(left,y,Z),[ex,ey]=P(left+pw,y,Z);
    this.line(bx,by,ex,ey,th.grid,.75);
    this.line(sideX,y,...P(sideX,y,Z),th.grid,.6);
    c.fillStyle=th.text;c.fillText(tickTxt[i],left-8-(offX<0?-offX:0)*0,y);
   });
   if(min<0&&max>0){const [ax,ay]=P(left,y0,0),[bx,by]=P(left+pw,y0,0);this.line(ax,ay,bx,by,th.text,1,[3,3])}
   c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle=th.text;
   const maxTicks=Math.max(2,Math.floor(pw/74)),skip=Math.max(1,Math.ceil(len/maxTicks));
   for(let i=0;i<len;i+=skip)c.fillText(String(labels[i]??'').slice(0,16),sx(i),h-bottom+16);
   const hv=this._hover&&this._hover.i<len?this._hover.i:null;
   const laneZ=Z/lanes;
   const order=[...ds.keys()].reverse(); // do fundo para a frente
   if(isBar){
    const group=pw/len,bw=Math.max(3,Math.min(46,group*.62));
    const idx=[...Array(len).keys()];if(ux<0)idx.reverse();
    this._g3list=null; /* v53ae: 3D no estilo do mapa de Relatórios (prismas desenhados), sem WebGL */
    order.forEach(si=>{
     const s=ds[si],z0=si*laneZ+laneZ*.14,z1=(si+1)*laneZ-laneZ*.14,dz=z1-z0;
     idx.forEach(i=>{
      const v=s.data[i];if(!isNum(v))return;
      const x0=sx(i)-bw/2,x1=sx(i)+bw/2,yv=sy(Number(v)),yt=Math.min(y0,yv),ybot=Math.max(y0,yv);
      const col=toneOf(s,i,themeCol(Array.isArray(s.backgroundColor)?s.backgroundColor[i%s.backgroundColor.length]:(s.backgroundColor||s.borderColor||palette[si%palette.length])));
      const fo=this._hfOf(i),act=this._ha||0,a=1-.22*act*(1-fo),up=Number(v)>=0,glow=fo*act;
      const [fx0,fy0]=P(x0,yt,z0),[fx1]=P(x1,yt,z0),fb=P(x0,ybot,z0)[1],fh=Math.max(1.5,fb-fy0);
      if(this._g3list){c.save();c.globalAlpha=a*.9;c.fillStyle='rgba(0,0,0,.26)';c.filter='blur(7px)';c.beginPath();c.ellipse((fx0+fx1)/2+dz*ux*.5,P(x0,yb,z0)[1]+dz*uy*.5,(fx1-fx0)*.8,Math.max(3,dz*.4),0,0,Math.PI*2);c.fill();c.filter='none';c.restore();
       this._g3list.push({x0,x1,y0:yt,y1:Math.max(yt+1.5,ybot),z0,z1,col,alpha:a,focus:fo*act*.6,r:Math.min(6,(x1-x0)*.18),tip:up?yt:ybot,base:up?ybot:yt});return}
      /* v53ae: prisma igual ao do mapa de Relatórios: lateral escura, frente em degradê suave, topo claro */
      const pc=a<.999?shade(col,-(1-a)*1.1):col;c.save();if(glow>.01){c.shadowColor=shade(col,.1,.75*glow);c.shadowBlur=22*glow}Chart.prism(c,fx0,fx1,fy0,fy0+fh,dz*ux,dz*uy,pc);if(glow>.01){c.shadowBlur=0;c.shadowColor='transparent';c.globalCompositeOperation='lighter';c.globalAlpha=.22*glow;Chart.prism(c,fx0,fx1,fy0,fy0+fh,dz*ux,dz*uy,col)}
      c.restore();
     });
    });
    if(this._g3list){const L=this._g3list;this._g3list=null;const dpr=this.canvas.width/Math.max(1,this.w);if(!G3.render(c,this.w,this.h,L,ux,uy,dpr)){/* sem WebGL: nada */}}
   }else{
    if(hv!==null){const [ax,ay]=P(sx(hv),top,Z),[bx,by]=P(sx(hv),top+ph,0);this.line(sx(hv),top,sx(hv),top+ph,th.text,1,[2,3]);this.line(sx(hv),top,ax,ay,th.text,.6,[2,3])}
    order.forEach(si=>{
     const s=ds[si],col0=themeCol(s.borderColor||palette[si%palette.length]),z0=si*laneZ+laneZ*.2,dz=Math.max(5,laneZ*.6);
     const ng=s.negColor&&s.data.some(v=>isNum(v)&&+v<0)?themeCol(s.negColor):null,yz=P(0,sy(0),z0+dz/2)[1];
     (ng?[[col0,-9999,yz+9999],[ng,yz,99999]]:[[col0]]).forEach(([col,cy,chh])=>{if(ng){c.save();c.beginPath();c.rect(-9999,cy,99999,chh);c.clip()}
     const runs=[];let run=[];
     s.data.forEach((v,i)=>{if(!isNum(v)){if(!s.spanGaps&&!this.options?.spanGaps&&run.length){runs.push(run);run=[]}return}run.push({x:sx(i),y:sy(+v),i,v:+v})});
     if(run.length)runs.push(run);
     const smooth=(s.tension??0)>0;
     runs.forEach(r=>{
      if(r.length<2){const p=r[0];if(p){const [x,y]=P(p.x,p.y,z0);c.fillStyle=col;c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill()}return}
      const d=densePoints(r,smooth).map(p=>({x:P(p.x,p.y,z0)[0],y:P(p.x,p.y,z0)[1],ox:p.x,oy:p.y}));
      // "parede" sob a linha (área 3D) quando a série é preenchida ou é a única
      if(s.fill||lanes===1){
       const base=P(0,y0,z0)[1];
       const g=c.createLinearGradient(0,top,0,yb);g.addColorStop(0,shade(col,0,.42));g.addColorStop(1,shade(col,0,.02));
       c.fillStyle=g;c.beginPath();c.moveTo(d[0].x,base-(0)*0);d.forEach(p=>c.lineTo(p.x,p.y));c.lineTo(d[d.length-1].x,base);c.lineTo(d[0].x,base);c.closePath();c.fill();
      }
      // fita: cada segmento é um quadrilátero com sombreamento conforme a inclinação
      // A fita inteira num único caminho (sem "listras" entre segmentos): frente clara, fundo escuro.
      const g=c.createLinearGradient(d[0].x,d[0].y,d[0].x+dz*ux,d[0].y+dz*uy);g.addColorStop(0,shade(col,.18,.95));g.addColorStop(1,shade(col,-.32,.95));
      c.fillStyle=g;c.beginPath();d.forEach((p,k)=>k?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));for(let k=d.length-1;k>=0;k--)c.lineTo(d[k].x+dz*ux,d[k].y+dz*uy);c.closePath();c.fill();
      c.save();c.strokeStyle=shade(col,-.45,.9);c.lineWidth=1;c.beginPath();d.forEach((p,k)=>k?c.lineTo(p.x+dz*ux,p.y+dz*uy):c.moveTo(p.x+dz*ux,p.y+dz*uy));c.stroke();c.restore();
      c.save();c.strokeStyle=shade(col,.35,1);c.lineWidth=1.6;c.lineJoin='round';if(s.borderDash)c.setLineDash(s.borderDash);
      c.beginPath();d.forEach((p,k)=>k?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();c.restore();
      const rad=s.pointRadius??this.options?.elements?.point?.radius??(len<=45?2.5:0);
      r.forEach(p=>{const isH=hv===p.i,rr=isH?rad+2.5:rad;if(rr<=0)return;const [x,y]=P(p.x,p.y,z0+dz/2);c.beginPath();c.fillStyle=shade(col,.2,1);c.arc(x,y,rr,0,Math.PI*2);c.fill();if(isH){c.strokeStyle=th.panel;c.lineWidth=1.5;c.stroke()}});
     });
     if(ng)c.restore()});
    });
   }
   if(useLegend)this.drawLegend(ds);
   c.restore();
   this._pie=null;
   this._plot={left,top,pw,ph,len,labels,ds:this.data.datasets||[],sx,sy,min,max,isBar};
  }
  /* ===== Pizza/rosca 3D: elipse inclinada com paredes laterais e giro por arraste ===== */
  drawPie3D(){
   const c=this.ctx,w=this.w,h=this.h,ds=this._dsList(),th=this._th,v3=this._v3;
   const vals=(ds[0]?.data||[]).map(x=>Math.abs(Number(x)||0)),total=vals.reduce((a,b)=>a+b,0);
   if(!total){this.drawEmpty();return}
   const labels=this.data.labels||[],compact=w<340,k=this._tiltK(),H=Math.max(6,8+v3.depth*2.6)*(this._zk??1);
   const r=Math.max(18,Math.min(compact?w*.32:w*.23,(h-H-24)/(2*k)*.95,h*.5)),cx=compact?w*.34:w*.35,cy=h*.47-H/2;
   const colors=ds[0].backgroundColor||palette,colOf=i=>themeCol(Array.isArray(colors)?colors[i%colors.length]:colors);
   const act=this._ha||0,hv=this._hover?.seg??null,a0=-Math.PI/2+(this._rot??0),TAU=Math.PI*2;
   const segs=[];let a=a0;
   vals.forEach((v,i)=>{if(!v)return;const e=a+v/total*TAU*(this._sweep??1);segs.push({i,start:a,end:e,v});a=e});
   const off=sg=>{const f=this._hfOf(sg.i)*act;if(f<.004)return [0,0];const m=(sg.start+sg.end)/2;return [Math.cos(m)*6*f,Math.sin(m)*6*f*k]};
   const doughnut=this.type==='doughnut',ri=doughnut?r*.55:0;
   // sombra no "chão"
   c.save();c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.ellipse(cx,cy+H+6,r*1.02,r*k*1.02,0,0,TAU);c.fill();c.restore();
   // intervalos visíveis da parede externa (metade da frente: seno > 0)
   const vis=(s,e)=>{const out=[];for(let base=Math.floor((s)/TAU)*TAU-TAU;base<e+TAU;base+=TAU){const lo=Math.max(s,base),hi=Math.min(e,base+Math.PI);if(hi>lo)out.push([lo,hi])}return out};
   const wallDraw=(sg,rad,ivals,col)=>ivals.forEach(([s0,e0])=>{const [ox,oy]=off(sg);c.beginPath();c.ellipse(cx+ox,cy+oy,rad,rad*k,0,s0,e0);c.lineTo(cx+ox+Math.cos(e0)*rad,cy+oy+Math.sin(e0)*rad*k+H);c.ellipse(cx+ox,cy+oy+H,rad,rad*k,0,e0,s0,true);c.closePath();
     const g=c.createLinearGradient(cx-rad,0,cx+rad,0);g.addColorStop(0,shade(col,-.5));g.addColorStop(.5,shade(col,-.22));g.addColorStop(1,shade(col,-.55));c.fillStyle=g;c.fill()});
   // paredes externas: das mais distantes do centro visual para as mais próximas
   [...segs].sort((p,q)=>Math.sin((p.start+p.end)/2)-Math.sin((q.start+q.end)/2)).forEach(sg=>wallDraw(sg,r,vis(sg.start,sg.end),colOf(sg.i)));
   // faces radiais nas bordas do segmento destacado (efeito de "fatia puxada")
   segs.forEach(sg=>{if(this._hfOf(sg.i)*act<.02)return;{const [ox,oy]=off(sg);[sg.start,sg.end].forEach(t=>{c.fillStyle=shade(colOf(sg.i),-.2);c.beginPath();c.moveTo(cx+ox+Math.cos(t)*ri,cy+oy+Math.sin(t)*ri*k);c.lineTo(cx+ox+Math.cos(t)*r,cy+oy+Math.sin(t)*r*k);c.lineTo(cx+ox+Math.cos(t)*r,cy+oy+Math.sin(t)*r*k+H);c.lineTo(cx+ox+Math.cos(t)*ri,cy+oy+Math.sin(t)*ri*k+H);c.closePath();c.fill()})}})
   // v53au: rosca — parede interna (metade de trás) de cada fatia, já com o deslocamento dela, ANTES das tampas;
   // as tampas viram anéis. Antes o furo era pintado por cima no fim e "cortava" a fatia destacada.
   if(doughnut)segs.forEach(sg=>{const [ox,oy]=off(sg),iv=[];for(let base=Math.floor(sg.start/TAU)*TAU-TAU;base<sg.end+TAU;base+=TAU){const lo=Math.max(sg.start,base+Math.PI),hi=Math.min(sg.end,base+TAU);if(hi>lo)iv.push([lo,hi])}
    if(!iv.length)return;c.save();c.beginPath();c.ellipse(cx+ox,cy+oy,ri,ri*k,0,0,TAU);c.clip();
    iv.forEach(([s0,e0])=>{c.beginPath();c.ellipse(cx+ox,cy+oy,ri,ri*k,0,s0,e0);c.lineTo(cx+ox+Math.cos(e0)*ri,cy+oy+Math.sin(e0)*ri*k+H);c.ellipse(cx+ox,cy+oy+H,ri,ri*k,0,e0,s0,true);c.closePath();
     const g=c.createLinearGradient(cx-ri,0,cx+ri,0);g.addColorStop(0,shade(colOf(sg.i),-.55));g.addColorStop(.5,shade(colOf(sg.i),-.35));g.addColorStop(1,shade(colOf(sg.i),-.6));c.fillStyle=g;c.fill()});c.restore()});
   // tampas
   segs.forEach(sg=>{
    const [ox,oy]=off(sg),col=colOf(sg.i),full=sg.end-sg.start>=Math.PI*2-1e-6;
    c.beginPath();
    if(doughnut){if(full){c.ellipse(cx+ox,cy+oy,r,r*k,0,0,TAU);c.moveTo(cx+ox+ri,cy+oy);c.ellipse(cx+ox,cy+oy,ri,ri*k,0,TAU,0,true)}else{c.ellipse(cx+ox,cy+oy,r,r*k,0,sg.start,sg.end);c.ellipse(cx+ox,cy+oy,ri,ri*k,0,sg.end,sg.start,true);c.closePath()}}
    else if(full)c.ellipse(cx+ox,cy+oy,r,r*k,0,0,TAU);else{c.moveTo(cx+ox,cy+oy);c.ellipse(cx+ox,cy+oy,r,r*k,0,sg.start,sg.end);c.closePath()}
    const dm=.22*act*(1-this._hfOf(sg.i)),g=c.createRadialGradient(cx-r*.3,cy-r*k*.6,r*.1,cx,cy,r*1.1);g.addColorStop(0,shade(col,.22-dm));g.addColorStop(1,shade(col,-.06-dm));
    c.save();c.fillStyle=g;c.fill('evenodd');c.restore();if(segs.length>1){c.strokeStyle=shade(th.panel,0,.55);c.lineWidth=1;c.stroke()}
   });
   if(v3.shine){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(cx-r*.35,cy-r*k*.55,0,cx-r*.35,cy-r*k*.55,r*.9);g.addColorStop(0,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.ellipse(cx,cy,r,r*k,0,0,TAU);if(doughnut){c.moveTo(cx+ri,cy);c.ellipse(cx,cy,ri,ri*k,0,TAU,0,true)}c.fill('evenodd');c.restore()}
   const tx=Math.min(cx+r+18,w*.64);c.textBaseline='alphabetic';
   pieLegend(c,th,labels,vals,colOf,tx,w,h,fmt,this.font(10.5));
   this._pie={cx,cy,r,k,a0,segments:segs,sum:total,labels,vals};this._plot=null;
  }
  /* ---------- interação ---------- */
  _pointer(e){
   if(!this.ctx||!this.w||this._raf||this._drag?.moved)return;
   const rect=this.canvas.getBoundingClientRect(),zx=rect.width/this.w||1,zy=rect.height/this.h||1,x=(e.clientX-rect.left)/zx,y=(e.clientY-rect.top)/zy;
   let text='',hover=null;
   if(this._plot){
    const p=this._plot;
    if(x>=p.left-10&&x<=p.left+p.pw+10&&y>=p.top&&y<=p.top+p.ph+5){
     const i=Math.max(0,Math.min(p.len-1,Math.round(p.isBar?(x-p.left)/p.pw*p.len-.5:(x-p.left)/p.pw*(p.len-1)||0)));
     hover={i};
     text=`${p.labels[i]??'Dados'} · `+p.ds.filter(s=>Array.isArray(s?.data)).map(s=>`${s.label||'Valor'}: ${isNum(s.data[i])?fmt(+s.data[i],2):'—'}`).join('  |  ');
    }
   }else if(this._pie){
    const p=this._pie,k=p.k||1,dist=Math.hypot(x-p.cx,(y-p.cy)/k);
    if(dist<=p.r+6){
     let a=Math.atan2((y-p.cy)/k,x-p.cx);const a0=p.a0??-Math.PI/2;while(a<a0)a+=Math.PI*2;while(a>a0+Math.PI*2)a-=Math.PI*2;
     const seg=p.segments.find(z=>a>=z.start&&a<=z.end);
     if(seg){hover={seg:seg.i};text=`${p.labels[seg.i]||'Valor'}: ${fmt(seg.v,2)} (${fmt(seg.v/p.sum*100)}%)`}
    }
   }
   if(!text){this._leave();return}
   const changed=!this._hover||this._hover.i!==hover.i||this._hover.seg!==hover.seg;
   this._hover=hover;
   if(changed)this._hoverAnim();
   this._showTip(text,e.clientX,e.clientY);
  }
  /* v53x: realce do mouse com transição suave (as outras barras esmaecem e voltam aos poucos, sem salto) */
  _hfOf(i){return this._hf?.get(i)||0}
  _hoverAnim(){if(this._hvRaf)return;let last=performance.now();if(!this._hf)this._hf=new Map();if(this._ha==null)this._ha=0;
   const step=now=>{this._hvRaf=0;if(this.destroyed||!this.canvas?.isConnected)return;const dt=Math.min(64,now-last);last=now;const k=1-Math.exp(-dt/(this._motionOn()?90:1));
    const ti=this._hover?(this._hover.i!=null?this._hover.i:(this._hover.seg!=null?this._hover.seg:null)):null;let moving=false;
    const ta=this._hover?1:0;this._ha+=(ta-this._ha)*k;if(Math.abs(ta-this._ha)>.004)moving=true;else this._ha=ta;
    if(ti!=null&&!this._hf.has(ti))this._hf.set(ti,0);
    this._hf.forEach((v,key)=>{const t=key===ti?1:(this._hover?0:v);const nv=v+(t-v)*k;if(Math.abs(t-nv)>.004){this._hf.set(key,nv);moving=true}else{if(t===0&&this._ha===0)this._hf.delete(key);else this._hf.set(key,t)}});
    if(!this._hover&&this._ha===0)this._hf.clear();
    if(!this._raf&&this.w)this._paint(1);
    if(moving)this._hvRaf=requestAnimationFrame(step)};
   this._hvRaf=requestAnimationFrame(step)}
  _leave(){
   if(this._hover){this._hover=null;this._hoverAnim()}
   this._removeTip();
  }
  _showTip(text,cx,cy){
   // v53cl: gráfico dentro de uma janela (ex.: Evolução da banca por dia) → a dica nasce DENTRO da janela;
   // no body ela ficava atrás da janela (a janela aberta fica na camada de cima da página).
   const host=(this.canvas&&this.canvas.closest&&this.canvas.closest('dialog[open]'))||document.body;
   if(this.tip&&this.tip.parentNode!==host){this.tip.remove();this.tip=null}
   if(!this.tip){this.tip=document.createElement('div');this.tip.className='chart-tip';this.tip.setAttribute('role','tooltip');host.append(this.tip);requestAnimationFrame(()=>this.tip&&this.tip.classList.add('on'))}
   this.tip.textContent=text;
   const tw=this.tip.offsetWidth||200,th=this.tip.offsetHeight||30,dr=host!==document.body?host.getBoundingClientRect():null,x=dr&&cx+14+tw>dr.right-8?Math.max(8,cx-tw-14):Math.max(8,Math.min(innerWidth-tw-8,cx+14)),y=Math.max(8,Math.min(innerHeight-th-8,cy-th-12));
   this.tip.style.left=x+'px';this.tip.style.top=y+'px';
   if(host!==document.body){const r=this.tip.getBoundingClientRect();if(Math.abs(r.left-x)>.5||Math.abs(r.top-y)>.5){this.tip.style.left=(2*x-r.left)+'px';this.tip.style.top=(2*y-r.top)+'px'}}
  }
  _removeTip(){
   const t=this.tip;if(!t)return;this.tip=null;
   t.classList.remove('on');
   setTimeout(()=>t.remove(),140);
  }
 }
 window.Chart=Chart;Chart.g3=G3;Chart.prism=prism;Chart.shade=shade;
 // Salvaguarda: mudança de zoom/DPR e troca de tema redesenham (RO já cobre o tamanho).
 let rs=0;
 addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{document.querySelectorAll('canvas').forEach(cv=>instances.get(cv)?._queueResize())},120)},{passive:true});
})();
