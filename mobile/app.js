/* Controle de Banca · app.js
   Inicialização. Este é o ÚLTIMO script do app: todos os módulos já foram carregados. */
load();navReconcile();fxInit();initExtras();all();initFeatures();navInitialize();$('#diDate').value=today();initializeFloatingPhases();initSettingsUI();NUMFX.init();
requestAnimationFrame(()=>requestAnimationFrame(()=>{document.documentElement.dataset.ready='1'}));
/* PC: cópia offline (sw.js) para o site abrir com o servidor desligado. O celular registra o dele em mobile.js. */
if(!document.documentElement.dataset.mobileApp&&'serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(r=>r.update()).catch(()=>{}),{once:true});
}
