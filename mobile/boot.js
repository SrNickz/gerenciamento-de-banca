/* Aplica o tema salvo ANTES da primeira pintura (evita o "pisca" do tema padrão). */
(function(){try{var b=JSON.parse(localStorage.getItem('banca-boot')||'null');if(!b)return;var r=document.documentElement;
for(var k in b.data)r.setAttribute('data-'+k,b.data[k]);for(var v in b.vars)r.style.setProperty(v,b.vars[v]);
if(b.cs)r.style.setProperty('color-scheme',b.cs);}catch(e){}})();
/* v53s: visual moderno (ícones novos, fontes, figuras) ligado ANTES da primeira pintura. Sem isso a página aparecia
   alguns instantes no estilo antigo (emojis) até o JavaScript terminar de carregar. A página fica invisível por um
   instante até os ícones serem trocados (no máximo 2,5 s, mesmo se algo falhar). */
(function(){try{var r=document.documentElement,s=JSON.parse(localStorage.getItem('banca3')||'null'),ui=(s&&s.set&&s.set.ui)||{};
if(ui.look==='classic')return;var v=ui.v53||{};
r.setAttribute('data-look','m');r.setAttribute('data-icons53',v.icons||'duo');r.setAttribute('data-cards53',v.cards||'glow');r.setAttribute('data-sec53',v.sec||'modern');r.setAttribute('data-art53move',v.move||'on');
r.setAttribute('data-l53boot','1');setTimeout(function(){r.removeAttribute('data-l53boot')},2500);}catch(e){}})();
/* v53dg: modo Poker marcado antes da 1ª pintura (o site do Bac Bo nem aparece). */
(function(){try{if(localStorage.getItem('banca-modo-v1')==='poker')document.documentElement.setAttribute('data-modo','poker')}catch(e){}})();
