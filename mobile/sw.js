/* Offline cache: somente os arquivos estáticos do app; os dados ficam no
   armazenamento do navegador, protegidos pelas mesmas opções de backup. */
const CACHE_NAME='controle-banca-mobile-v51-nuvem';
const APP_ASSETS=['./','./index.html','./style.css','./pro.css','./mobile.css','./kit.css','./charts-lite.js','./core.js','./motion.js','./render.js','./ui.js','./effects.js','./pages.js','./extras.js','./particles.js','./features.js','./app.js','./ready.js','./mobile.js','./nuvem.js','./nuvem-config.js','./nuvem-inicio.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./favicon-32.png','./boot.js','./boot2.js'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(k=>k.startsWith('controle-banca-mobile-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  // Nunca armazenar respostas privadas nem operar fora da pasta mobile.
  if(url.pathname.startsWith('/api/')||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  // Rede primeiro, mas com limite de tempo: sem Wi-Fi de casa (4G, por exemplo) o endereço do PC nunca responde,
  // então depois de 2,5 s abre a cópia salva e o app funciona com os dados do próprio celular.
  const key=req.mode==='navigate'?'./index.html':req;
  event.respondWith(new Promise(resolve=>{
    let done=false;
    const finish=r=>{if(!done&&r){done=true;resolve(r);return true}return false};
    const timer=setTimeout(()=>{caches.match(key).then(finish)},2500);
    fetch(req).then(response=>{
      clearTimeout(timer);
      if(response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(key,copy)).catch(()=>{})}
      finish(response);
    }).catch(()=>{
      clearTimeout(timer);
      caches.match(key).then(r=>{if(!finish(r)&&!done){done=true;resolve(Response.error())}});
    });
  }));
});
