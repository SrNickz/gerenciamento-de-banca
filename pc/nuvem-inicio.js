/* Controle de Banca · nuvem: decide antes da primeira pintura se a tela de login deve cobrir o site. */
(()=>{let ok=false;try{const s=JSON.parse(localStorage.getItem('banca-nuvem-sessao-v1')||'null');ok=!!(s&&s.refresh)}catch(_){}
try{const C=window.BANCA_NUVEM||{},v=C.visitante!==undefined?!!C.visitante:!!C.cadastro;if(!ok&&v&&localStorage.getItem('banca-nuvem-visitante-v1')==='1')ok=true}catch(_){}
if(!ok)document.documentElement.dataset.auth='out'})();
