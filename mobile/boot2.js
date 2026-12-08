/* Estado recolhido do menu lateral, aplicado logo após o <aside> (antes da primeira pintura). */
(function(){try{var b=JSON.parse(localStorage.getItem('banca-boot')||'null');var s=document.getElementById('side');if(b&&b.sb&&s)s.classList.add('c')}catch(e){}})();
/* v24: categorias do menu recolhidas também antes da primeira pintura (sem "pulo" ao abrir). */
(function(){try{var b=JSON.parse(localStorage.getItem('banca-boot')||'null');if(!b||!b.nc||!b.nc.length)return;
var t=document.getElementById('tabs');if(!t)return;b.nc.forEach(function(c){var h=t.querySelector('.nav-cat[data-cat="'+c+'"]');if(h){h.classList.add('closed');h.setAttribute('aria-expanded','false')}
t.querySelectorAll('button[data-cat="'+c+'"]:not(.on)').forEach(function(x){x.classList.add('nav-gone');x.tabIndex=-1})})}catch(e){}})();
