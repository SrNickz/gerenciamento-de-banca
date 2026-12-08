/* Um link só: abre sozinho a versão do PC ou do celular.
   Para escolher na mão, abra o endereço com ?escolher no final. A escolha manual fica lembrada. */
(()=>{
const K='banca-versao-v1',q=new URLSearchParams(location.search);
if(q.has('escolher')){addEventListener('click',e=>{const a=e.target.closest('a[data-v]');if(a)try{localStorage.setItem(K,a.dataset.v)}catch(_){}});return}
let v=null;try{v=localStorage.getItem(K)}catch(_){}
if(v!=='pc'&&v!=='mobile'){
 const toque=matchMedia('(pointer:coarse)').matches,estreito=Math.min(screen.width,screen.height)<760;
 v=(/Android|iPhone|iPod|Mobile/i.test(navigator.userAgent)||(toque&&estreito))?'mobile':'pc';
}
document.documentElement.dataset.ir='1';
location.replace(v+'/'+location.hash);
})();
