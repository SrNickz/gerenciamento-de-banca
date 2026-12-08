/* Controle de Banca · PC — cópia offline do site.
   Com o servidor desligado, https://localhost:8765/pc/ continua abrindo (mesmo endereço = mesmos dados
   do navegador). Somente arquivos do app; /api/ e dados nunca passam pelo cache.
   Ao ligar o servidor de novo, a sincronização envia sozinha o que foi feito offline. */
const CACHE_NAME='controle-banca-pc-v52-nuvem';
const APP_ASSETS=['./','./index.html','./style.css','./pro.css','./kit.css','./charts-lite.js','./core.js','./motion.js','./render.js','./ui.js','./effects.js','./pages.js','./extras.js','./particles.js','./features.js','./app.js','./ready.js','./nuvem.js','./nuvem-config.js','./nuvem-inicio.js','./icon-192.png','./icon-512.png','./favicon-32.png','./boot.js','./boot2.js'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  // Apaga caches antigos/incompletos do PC (eram a causa da página "travada" sem estilo).
  // Os caches do celular (controle-banca-mobile-*) são de outro app e ficam como estão.
  event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(k=>k!==CACHE_NAME&&!k.startsWith('controle-banca-mobile-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.startsWith('/api/')||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  const key=req.mode==='navigate'?'./index.html':req;
  const fromCache=()=>caches.open(CACHE_NAME).then(c=>c.match(key,{ignoreSearch:true}));
  // Rede primeiro (servidor ligado = sempre a versão nova). Servidor desligado: a conexão é recusada na hora
  // e a cópia salva abre direto; se a rede travar, a cópia abre após 2,5 s.
  event.respondWith(new Promise(resolve=>{
    let done=false;
    const finish=r=>{if(!done&&r){done=true;resolve(r);return true}return false};
    const timer=setTimeout(()=>{fromCache().then(finish)},2500);
    fetch(req).then(response=>{
      clearTimeout(timer);
      if(response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(key,copy)).catch(()=>{})}
      finish(response);
    }).catch(()=>{
      clearTimeout(timer);
      fromCache().then(r=>{if(!finish(r)&&!done){done=true;resolve(Response.error())}});
    });
  }));
});
