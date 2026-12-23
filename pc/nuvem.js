/* Controle de Banca — login e sincronização pela nuvem (Supabase). Substitui o sync-local.js da versão Wi-Fi.
 * - Login com nome de usuário + senha. Quem confere a senha é o Supabase (no servidor dele), não este código.
 * - Os dados ficam numa linha da tabela "bancas", que só o dono enxerga (RLS no banco).
 * - Mesma lógica de antes: online sincroniza sozinho; mudou dos dois lados, pede para você escolher.
 * - A aparência vai do PC/notebook para o celular (o celular não manda a dele).
 * - Configurações (tema, layout, quadros, filtros, tudo que não é registro) ficam na conta, separadas por tipo de
 *   aparelho (pc / mobile): limpar cookies ou sair e entrar de novo traz tudo de volta.
 * Gerado para pc\ e mobile\ por desenvolvimento_v53\nuvem\gerar_site.py — edite a cópia de lá. */
(()=>{
'use strict';
const C=window.BANCA_NUVEM||{};
const CFG_OK=/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(String(C.url||'').replace(/\/$/,''))&&C.chave&&!/COLE-AQUI/.test(C.chave);
const API=String(C.url||'').replace(/\/$/,'');
const DOM=String(C.dominio||'banca.app').toLowerCase();
const FIELDS=['games','ops','dep','wd','goals','periodGoals','diary','gl'];
const SESS='banca-nuvem-sessao-v1';
const META='banca-nuvem-sync-base-v1';
const PREF='banca-nuvem-sync-auto-v1';
const BACKUP='banca-nuvem-ultimo-backup-manual-v1';
const clone=v=>JSON.parse(JSON.stringify(v));
const getJSON=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))||def}catch(_){return def}};
const MOBILE=!!document.documentElement.dataset.mobileApp;
const PKM=document.documentElement.dataset.modo==='poker',PKB='banca3-poker'; // v53di modo Poker (ver extract)

/* ---------- sessão (Supabase Auth, só fetch, sem biblioteca externa) ---------- */
let sess=getJSON(SESS,null);
const saveSess=()=>{try{sess?localStorage.setItem(SESS,JSON.stringify(sess)):localStorage.removeItem(SESS)}catch(_){}};
const userOk=u=>/^[a-z0-9][a-z0-9._-]{2,29}$/.test(u);
const toEmail=u=>u+'@'+DOM;
class AuthError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
async function authCall(path,body,bearer){
 const h={apikey:C.chave,'Content-Type':'application/json'};if(bearer)h.Authorization='Bearer '+bearer;
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),9000);
 try{const res=await fetch(API+'/auth/v1/'+path,{method:'POST',headers:h,body:JSON.stringify(body||{}),cache:'no-store',signal:ctl.signal});
  let j={};try{j=await res.json()}catch(_){}
  if(!res.ok)throw new AuthError(j.error_code||j.code||j.error||('http_'+res.status),res.status);
  return j;
 }finally{clearTimeout(t)}
}
const keep=(j,nome)=>{sess={access:j.access_token,refresh:j.refresh_token,exp:Date.now()+(Number(j.expires_in)||3600)*1000,uid:j.user&&j.user.id,nome};saveSess()};
let refreshing=null;
async function accessToken(){
 if(!sess||!sess.refresh)throw new AuthError('sem_sessao',401);
 if(sess.access&&Date.now()<sess.exp-60000)return sess.access;
 if(!refreshing)refreshing=(async()=>{
  try{const j=await authCall('token?grant_type=refresh_token',{refresh_token:sess.refresh});keep(j,sess.nome);return sess.access}
  catch(e){if(e instanceof AuthError&&e.status>=400&&e.status<500){sess=null;saveSess()}throw e}
  finally{refreshing=null}
 })();
 return refreshing;
}

/* ---------- código de recuperação (site público, sem e-mail) ---------- */
const REC=C.recuperacao!==undefined?!!C.recuperacao:!!C.cadastro;
/* visitante (site público): usa sem conta, dados só neste aparelho, nada vai para a nuvem */
const VISOK=C.visitante!==undefined?!!C.visitante:!!C.cadastro,VIS='banca-nuvem-visitante-v1';
let visitante=VISOK&&!getJSON(SESS,null)&&localStorage.getItem(VIS)==='1';
const novoCodigo=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',b=crypto.getRandomValues(new Uint8Array(12));let s='';
 for(let i=0;i<12;i++){s+=A[b[i]&31];if(i===3||i===7)s+='-'}return s};
const normCod=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
async function rpc(fn,body,token){
 const h={apikey:C.chave,'Content-Type':'application/json'};
 if(token)h.Authorization='Bearer '+token;else if(/^eyJ/.test(String(C.chave)))h.Authorization='Bearer '+C.chave;
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),15000);
 try{const res=await fetch(API+'/rest/v1/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify(body||{}),cache:'no-store',signal:ctl.signal});
  let j=null;try{j=await res.json()}catch(_){}
  if(!res.ok)throw new AuthError((j&&(j.code||j.message))||('http_'+res.status),res.status);
  return j;
 }finally{clearTimeout(t)}
}
/* mostra o código uma vez, com copiar/baixar; só deixa seguir depois de marcar "guardei" */
function mostraCodigo(cod,titulo){return new Promise(ok=>{
 const d=document.createElement('div');d.id='nvCod';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
 d.innerHTML=`<div class="nv-cc"><div class="nv-ci" aria-hidden="true">🗝️</div><h2></h2>
 <p>Guarde este código. Ele é o <b>único jeito</b> de criar uma senha nova se você esquecer a sua.</p>
 <div class="nv-code" tabindex="0"></div>
 <div class="nv-cb"><button type="button" data-c="copiar">📋 Copiar</button><button type="button" data-c="baixar">⬇ Baixar .txt</button></div>
 <label class="nv-chk"><input type="checkbox"> Guardei meu código em um lugar seguro</label>
 <button type="button" class="nv-go" data-c="ok" disabled>Continuar</button></div>`;
 d.querySelector('h2').textContent=titulo||'Seu código de recuperação';d.querySelector('.nv-code').textContent=cod;
 const go=d.querySelector('[data-c=ok]'),chk=d.querySelector('.nv-chk input');chk.addEventListener('change',()=>{go.disabled=!chk.checked});
 d.addEventListener('click',e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;
  if(c==='copiar'){navigator.clipboard?.writeText(cod).then(()=>{e.target.textContent='✓ Copiado'},()=>{});}
  else if(c==='baixar'){const nome=(sess&&sess.nome)||'conta';const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([`Controle de Banca\nUsuário: ${nome}\nCódigo de recuperação: ${cod}\n\nUse em "Esqueci a senha" na tela de entrada. Cada código vale uma vez.\n`],{type:'text/plain'}));
   a.download=`codigo-recuperacao-${nome}.txt`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  else if(c==='ok'){d.remove();ok()}});
 document.body.append(d);setTimeout(()=>d.querySelector('.nv-code').focus(),60);
})}
async function gravaCodigoNovo(titulo){
 const cod=novoCodigo();
 await rpc('definir_codigo_recuperacao',{p_codigo:normCod(cod)},await accessToken());
 await mostraCodigo(cod,titulo);
}

/* ---------- banco: tabela "bancas" (uma linha por usuário) ---------- */
let cache={rev:-1,data:null};
async function rest(method,query,body){
 const token=await accessToken();
 const h={apikey:C.chave,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=representation'};
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),15000);
 try{const res=await fetch(API+'/rest/v1/bancas'+query,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:ctl.signal});
  let j=null;try{j=await res.json()}catch(_){}
  return {status:res.status,json:j};
 }finally{clearTimeout(t)}
}
/* Mesmo formato de resposta do antigo servidor do PC: {status, revision, data}. */
async function request(path,body){
 try{
  if(path==='state'&&body===undefined){
   const r=await rest('GET','?select=revision');
   if(r.status===401)return {status:401};
   if(r.status!==200)throw new Error('nuvem '+r.status);
   if(!r.json.length){cache={rev:0,data:null};return {status:200,revision:0,data:null}}
   const rev=r.json[0].revision;
   if(rev!==cache.rev||cache.data===null){ // só baixa tudo quando a revisão mudou
    const f=await rest('GET','?select=revision,data');
    if(f.status!==200||!f.json.length)throw new Error('nuvem '+f.status);
    cache={rev:f.json[0].revision,data:f.json[0].data};
   }
   return {status:200,revision:cache.rev,data:clone(cache.data)};
  }
  if(path==='state'){ // atualizar só se ninguém mudou desde a revisão conhecida
   const r=await rest('PATCH','?user_id=eq.'+encodeURIComponent(sess.uid)+'&revision=eq.'+Number(body.revision),{data:body.data});
   if(r.status===401)return {status:401};
   if(r.status===200&&r.json.length){cache={rev:r.json[0].revision,data:clone(body.data)};return {status:200,revision:cache.rev}}
   if(r.status===200)return {status:409};
   throw new Error('nuvem '+r.status);
  }
  if(path==='initialize'){
   const r=await rest('POST','',{data:body.data});
   if(r.status===401)return {status:401};
   if(r.status===201&&r.json.length){cache={rev:r.json[0].revision,data:clone(body.data)};return {status:200,revision:cache.rev}}
   if(r.status===409)return {status:409};
   throw new Error('nuvem '+r.status);
  }
 }catch(e){if(e instanceof AuthError&&!sess)return {status:401};throw e}
 return {status:400};
}

/* ---------- aparência compartilhada (igual à versão Wi-Fi v53by) ---------- */
const LOOK_SET=['theme','c','fc','monthColors','fx','anim','tr','chart3d','chartAnim','heat','sideSkin','navBar','navButtons','navLabels','customBase','customScheme','customGeo','siteView','infoOn'];
const LOOK_UI_SKIP=['zoom','maxw','align','cols','tiles','chartH'];
const LOOKB='banca-nuvem-aparencia-base-v1',LOOKR='banca-nuvem-aparencia-remota-v1',LOOKA='banca-nuvem-aparencia-aplicada-v1';
const sig=v=>{const t=JSON.stringify(v??null);let a=2166136261;for(let i=0;i<t.length;i++)a=Math.imul(a^t.charCodeAt(i),16777619);return (a>>>0).toString(36)+':'+t.length};
const curLook=()=>{const set={};for(const k of LOOK_SET)if(S.set[k]!==undefined)set[k]=clone(S.set[k]);
 const ui={};const u=S.set.ui&&typeof S.set.ui==='object'?S.set.ui:{};for(const k of Object.keys(u))if(!LOOK_UI_SKIP.includes(k))ui[k]=clone(u[k]);
 return {v:1,set,ui,themes:clone(Array.isArray(S.themes)?S.themes:[])}};
let remoteLook;try{const r=localStorage.getItem(LOOKR);remoteLook=r===null?undefined:JSON.parse(r)}catch(_){remoteLook=undefined}
let lookBase=localStorage.getItem(LOOKB);
const setRemoteLook=l=>{remoteLook=l&&typeof l==='object'?l:null;try{localStorage.setItem(LOOKR,JSON.stringify(remoteLook))}catch(_){}};
const lookFor=()=>{
 if(MOBILE)return remoteLook||undefined;
 const cur=curLook(),s=sig(cur);
 if(lookBase!==null&&s!==lookBase)return cur;
 if(lookBase===null&&remoteLook===null)return cur;
 return remoteLook||undefined;
};
const applyLookKeys=L=>{
 for(const k of Object.keys(L.set||{}))if(LOOK_SET.includes(k))S.set[k]=clone(L.set[k]);
 const u=S.set.ui&&typeof S.set.ui==='object'?S.set.ui:{},kp={};for(const k of LOOK_UI_SKIP)if(k in u)kp[k]=u[k];
 S.set.ui={...clone(L.ui||{}),...kp};
 if(Array.isArray(L.themes))S.themes=clone(L.themes);
};
function followLook(){
 if(!MOBILE||!remoteLook||remoteLook.v!==1)return false;
 const s=sig(remoteLook);if(localStorage.getItem(LOOKA)===s)return false;
 applyLookKeys(remoteLook);
 try{save();flushSave()}catch(_){}
 try{localStorage.setItem(LOOKA,s)}catch(_){}
 setTimeout(()=>location.reload(),250);return true;
}

/* ---------- configurações ligadas à conta (v53cu) ----------
 * Tudo do estado S que não é registro (S.set menos os limites, layouts, quadros, temas, filtros, simulador...)
 * + preferências guardadas fora do S (calendário, comparar, calculadora, conquistas).
 * Guardado em data.cfg = {pc:{...}, mobile:{...}}: PC e notebook dividem "pc"; o celular tem a dele.
 * Aparelho limpo (cookies apagados / entrou de novo) → recebe a da conta e recarrega.
 * Mudou aqui → vai para a conta. Mudou em outro aparelho do mesmo tipo e aqui não → aplica ao voltar para a aba. */
const KIND=MOBILE?'mobile':'pc';
const CFG_LS=['cal53','cmp53','qc53','ach53r','banca-wifi-indicador-v1'];
const CFGB='banca-nuvem-config-base-v1',CFGR='banca-nuvem-config-remota-v1',CFGT='banca-nuvem-config-recarregou';
const okCfg=c=>!!(c&&c.v===1&&c.S&&typeof c.S==='object'&&c.S.set&&typeof c.S.set==='object');
const curCfg=()=>{
 const s={};for(const k of Object.keys(S)){if(FIELDS.includes(k)||k==='plan')continue;
  if(k==='set'){const o=clone(S.set);delete o.w;delete o.l;if(PKM)o.gm=getJSON('banca3',{})?.set?.gm||'all';s.set=o}else s[k]=clone(S[k])}
 const ls={};for(const k of CFG_LS){try{const v=localStorage.getItem(k);if(v!==null)ls[k]=v}catch(_){}}
 return {v:1,S:s,ls};
};
let remoteCfg=getJSON(CFGR,null),cfgBase=localStorage.getItem(CFGB);
const setRemoteCfg=c=>{remoteCfg=c&&typeof c==='object'&&!Array.isArray(c)?c:null;try{localStorage.setItem(CFGR,JSON.stringify(remoteCfg))}catch(_){}};
const setCfgBase=v=>{cfgBase=v;try{localStorage.setItem(CFGB,v)}catch(_){}};
const cfgFor=()=>{const cur=curCfg(),r=remoteCfg&&okCfg(remoteCfg[KIND])?remoteCfg[KIND]:null;
 if(cfgBase===null)return r||cur;         // aparelho limpo: a da conta manda (aplicada em followCfg)
 if(sig(cur)!==cfgBase)return cur;        // mudou aqui: vai para a conta
 return r||cur;                           // não mudou aqui: mantém a da conta
};
const cfgAll=()=>{const o={};if(remoteCfg)for(const k of ['pc','mobile'])if(okCfg(remoteCfg[k]))o[k]=clone(remoteCfg[k]);o[KIND]=clone(cfgFor());return o};
const recarregouAgora=()=>{try{return Date.now()-Number(sessionStorage.getItem(CFGT)||0)<30000}catch(_){return false}};
const recarrega=msg=>{try{sessionStorage.setItem(CFGT,String(Date.now()))}catch(_){}
 try{if(msg&&typeof toast==='function')toast(msg)}catch(_){}
 setTimeout(()=>location.reload(),msg?650:250);return true};
function followCfg(podeRecarregar){
 const r=remoteCfg&&okCfg(remoteCfg[KIND])?remoteCfg[KIND]:null;
 if(!r){ // conta ainda sem configurações deste tipo: no PC limpo, pelo menos a aparência da conta volta
  if(!MOBILE&&cfgBase===null&&lookBase===null&&remoteLook&&remoteLook.v===1&&!(S.ops||[]).length&&!recarregouAgora()){
   silentImport=true;try{applyLookKeys(remoteLook);save();flushSave()}catch(_){}finally{silentImport=false}
   return recarrega('⚙ Aparência da sua conta aplicada');
  }
  return false;
 }
 const s=sig(r),cs=sig(curCfg());
 if(cs===s){if(cfgBase!==s)setCfgBase(s);return false}
 if(cfgBase!==null&&(cs!==cfgBase||!podeRecarregar))return false; // mudou aqui (vai para a conta) ou usando agora: aplica depois
 if(recarregouAgora())return false;
 try{localStorage.setItem('banca-nuvem-config-antes-v1',JSON.stringify({em:new Date().toISOString(),cfg:curCfg()}))}catch(_){} // cópia do que havia aqui
 silentImport=true;
 try{
  for(const k of Object.keys(r.S)){
   if(FIELDS.includes(k)||k==='plan')continue;
   if(k==='set')S.set={...clone(r.S.set),w:S.set.w,l:S.set.l,...(PKM?{gm:S.set.gm}:{})};else S[k]=clone(r.S[k]);
  }
  const ls=r.ls&&typeof r.ls==='object'?r.ls:{};
  for(const k of CFG_LS){try{typeof ls[k]==='string'?localStorage.setItem(k,ls[k]):localStorage.removeItem(k)}catch(_){}}
  if(MOBILE&&remoteLook&&remoteLook.v===1){applyLookKeys(remoteLook);try{localStorage.setItem(LOOKA,sig(remoteLook))}catch(_){}}
  save();flushSave();
 }catch(_){}finally{silentImport=false}
 setCfgBase(s);
 return recarrega('⚙ Configurações da sua conta aplicadas');
}

/* ---------- dados ---------- */
/* v53dg Poker: fica numa chave própria (fora do S do Bac Bo) e vai para a conta como data.pk (sessões, juntadas por id)
   e data.pkc (banca inicial). Só aparece em data quando a pessoa já usou a página Poker (hash dos outros não muda). */
const PKK='banca-poker-v1';
const pkGet=()=>{const p=getJSON(PKK,null);return p&&typeof p==='object'&&!Array.isArray(p)?p:null};
function pkApply(d){
 if(!d||(d.pk===undefined&&d.pkc===undefined))return;
 const cur=pkGet()||{},n={v:1,s:Array.isArray(d.pk)?clone(d.pk):(Array.isArray(cur.s)?cur.s:[]),c:d.pkc&&typeof d.pkc==='object'&&!Array.isArray(d.pkc)?clone(d.pkc):(cur.c||{})};
 if(JSON.stringify(n.s)===JSON.stringify(cur.s)&&JSON.stringify(n.c)===JSON.stringify(cur.c))return;
 try{localStorage.setItem(PKK,JSON.stringify(n))}catch(_){}
 try{window.dispatchEvent(new CustomEvent('banca:poker'))}catch(_){}
}
/* v53di MODO POKER: o site inteiro roda com registros do poker (core.js banca3-poker). Na conta eles vão em data.pkb
   ({games, ops, dep, wd, goals, periodGoals, diary, gl, limits, plan}); os do Bac Bo continuam no topo de data, como sempre.
   No modo Poker o S tem os registros do poker e os do Bac Bo são lidos/gravados direto em banca3 (e vice-versa). */
const BAC0=()=>({games:[{id:'bacbo',name:'Meu jogo',init:0}],ops:[],dep:[],wd:[],goals:{},periodGoals:[],diary:[],gl:{wk:0,mo:0,dd:0},set:{w:{m:'%',v:10},l:{m:'%',v:20},gm:'all'}});
const recsOf=(st,lim)=>{const o={};for(const k of FIELDS)if(st[k]!==undefined)o[k]=clone(st[k]);o.limits={w:clone(lim&&lim.w||{m:'%',v:10}),l:clone(lim&&lim.l||{m:'%',v:20})};
 if(st.plan&&typeof PLAN0==='function'&&JSON.stringify(st.plan)!==JSON.stringify(PLAN0()))o.plan=clone(st.plan);if(Array.isArray(st.bonus))o.bonus=clone(st.bonus);return o}; // v53dm: bonus = rakeback/bônus, só depois do 1º uso
const bacRecs=()=>{if(!PKM)return recsOf(S,S.set);const b=getJSON('banca3',null);const x=b&&Array.isArray(b.ops)?b:BAC0();for(const k of FIELDS)if(x[k]===undefined)x[k]=BAC0()[k];return recsOf(x,x.set||{})};
const pokRecs=()=>{if(PKM)return recsOf(S,S.set);const r=getJSON(PKB,null);return r&&Array.isArray(r.ops)?recsOf(r,r.lim||{}):null};
const putRecs=(st,d,set)=>{for(const k of FIELDS)if(d[k]!==undefined)st[k]=clone(d[k]);
 if(d.limits){if(d.limits.w)set.w=clone(d.limits.w);if(d.limits.l)set.l=clone(d.limits.l)}
 if(d.plan&&typeof d.plan==='object'&&!Array.isArray(d.plan))st.plan=clone(d.plan);
 if(Array.isArray(d.bonus))st.bonus=clone(d.bonus);
 if(set.gm&&set.gm!=='all'&&!(st.games||[]).some(g=>g.id===set.gm))set.gm='all'};
function bacPut(d){if(!PKM){putRecs(S,d,S.set);return}
 const b=getJSON('banca3',null),x=b&&Array.isArray(b.ops)?b:BAC0();x.set=x.set||{};putRecs(x,d,x.set);
 try{localStorage.setItem('banca3',JSON.stringify(x))}catch(_){}}
function pokPut(d){if(!d||typeof d!=='object'||!Array.isArray(d.ops))return;if(PKM){putRecs(S,d,S.set);return}
 const r=getJSON(PKB,null)||{v:1,games:[{id:'poker',name:'Poker',init:0}],gm:'all'},z={gm:r.gm||'all',w:r.lim&&r.lim.w,l:r.lim&&r.lim.l};
 putRecs(r,d,z);r.v=1;r.gm=z.gm;r.lim={w:z.w||{m:'%',v:10},l:z.l||{m:'%',v:20}};
 try{localStorage.setItem(PKB,JSON.stringify(r))}catch(_){}}
const extract=()=>{
 const data=bacRecs();const pr=pokRecs();if(pr)data.pkb=pr;
 const look=lookFor();if(look)data.look=clone(look);
 if(perfil)data.perfil=clone(perfil);
 data.cfg=cfgAll();
 const pk=pkGet();if(pk){data.pk=Array.isArray(pk.s)?clone(pk.s):[];data.pkc=pk.c&&typeof pk.c==='object'&&!Array.isArray(pk.c)?clone(pk.c):{}}
 return data;
};
const hasRecords=d=>Boolean(d.pk?.length||(d.pkb&&typeof d.pkb==='object'&&hasRecords(d.pkb))||d.ops?.length||d.dep?.length||d.wd?.length||d.diary?.length||d.bonus?.length||d.periodGoals?.length||
 (d.games||[]).some(g=>Number(g.init)!==0)||Object.keys(d.goals||{}).length||Object.values(d.gl||{}).some(Boolean));
const hash=d=>{const s=JSON.stringify(d);let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b^s.charCodeAt(i),2246822519)}
 return (a>>>0).toString(16)+':'+(b>>>0).toString(16)+':'+s.length;
};
const valid=d=>d&&typeof d==='object'&&Array.isArray(d.ops)&&Array.isArray(d.games)&&d.ops.length<=50000&&d.games.length<=1000&&FIELDS.every(k=>k in d);
let base=getJSON(META,{hash:'',revision:-1,offlineDirty:false});
if(typeof base.hash!=='string')base={hash:'',revision:-1,offlineDirty:false};
let auto=getJSON(PREF,true)!==false;
let connected=false,pending=false,busy=false,sending=false,silentImport=false,queued=false;
let remoteHash='';
let reconnectTimer=0,lastLabel='iniciando…';

/* ---------- indicador e Personalizar → Sincronização ---------- */
const indicator=document.createElement('button');indicator.id='lan-status';indicator.type='button';
const MODE_KEY='banca-wifi-indicador-v1';
const applyMode=m=>{m=['mini','full','off'].includes(m)?m:'mini';indicator.dataset.mode=m;const sel=document.getElementById('lan-indicator');if(sel&&sel.value!==m)sel.value=m;return m};
applyMode(localStorage.getItem(MODE_KEY));
document.body.append(indicator);
document.getElementById('lan-indicator')?.addEventListener('change',e=>{const m=applyMode(e.target.value);try{localStorage.setItem(MODE_KEY,m)}catch(_){}});
const controls={card:document.getElementById('lan-settings'),status:document.getElementById('lan-setting-status'),detail:document.getElementById('lan-setting-detail'),auto:document.getElementById('lan-auto'),push:document.getElementById('lan-push'),pull:document.getElementById('lan-pull'),refresh:document.getElementById('lan-refresh'),pair:document.getElementById('lan-pair'),export:document.getElementById('lan-export')};
const saveMeta=()=>{try{localStorage.setItem(META,JSON.stringify(base))}catch(_){}};
const setStatus=(label,type='muted',detail='')=>{
 lastLabel=label;const txt='Nuvem: '+label;if(indicator.textContent!==txt){indicator.textContent=txt;indicator.title=txt;indicator.setAttribute('aria-label',txt)}indicator.dataset.ok=type==='ok'?'1':'0';indicator.dataset.bad=type==='bad'?'1':'0';
 if(controls.status){controls.status.textContent=label+(sess&&sess.nome?' · '+sess.nome:'');controls.status.dataset.state=type}
 if(controls.detail)controls.detail.textContent=detail||(pending?'Alterações pendentes: escolha qual versão manter.':'Seus registros ficam salvos na nuvem e neste aparelho.');
 if(controls.auto)controls.auto.checked=auto;
 if(controls.push)controls.push.disabled=busy||!connected;
 if(controls.pull)controls.pull.disabled=busy||!connected;
 if(controls.refresh)controls.refresh.disabled=busy;
 if(controls.pair)controls.pair.disabled=!sess;
 if(typeof pintaPerfil==='function'&&document.getElementById('nvPerfil'))try{pintaPerfil()}catch(_){}
};
indicator.addEventListener('click',()=>{
 if(!sess){showLogin();return}
 document.querySelector('#tabs [data-t="cfg"]')?.click();
 controls.card?.scrollIntoView({behavior:'smooth',block:'center'});
});

const BASED='banca-nuvem-sync-base-dados-v1';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const withIds=a=>Array.isArray(a)&&a.every(x=>x&&typeof x==='object'&&x.id!=null);
function mergeArr(b,l,r){ // por id: o que mudou só de um lado vence; mudou dos dois, vence a nuvem; apagado de um lado sem mudança do outro, sai
 const B=new Map(b.map(x=>[x.id,x])),L=new Map(l.map(x=>[x.id,x])),R=new Map(r.map(x=>[x.id,x]));
 const out=[],seen=new Set(),put=x=>{if(!seen.has(x.id)){seen.add(x.id);out.push(x)}};
 for(const x of r){const lx=L.get(x.id),bx=B.get(x.id);
  if(lx){put(bx&&same(lx,bx)?x:(bx&&same(x,bx)?lx:x))}
  else if(!(bx&&same(x,bx)))put(x);}
 for(const x of l){if(R.has(x.id))continue;const bx=B.get(x.id);if(!(bx&&same(x,bx)))put(x)}
 return out;
}
function merge3(b,l,r){
 b=b||{};const out={};
 for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
  const bv=b[k],lv=l[k],rv=r[k];
  if(withIds(lv)&&withIds(rv)&&(bv===undefined||withIds(bv)))out[k]=mergeArr(bv||[],lv,rv);
  else if(k==='pkb'&&lv&&rv&&typeof lv==='object'&&typeof rv==='object')out[k]=merge3(bv&&typeof bv==='object'?bv:{},lv,rv); // registros do poker: mesma junção por id
  else if(lv&&rv&&typeof lv==='object'&&typeof rv==='object'&&!Array.isArray(lv)&&!Array.isArray(rv)&&k!=='look'&&k!=='perfil'&&k!=='limits'){
   const o={},bo=bv&&typeof bv==='object'?bv:{};for(const kk of new Set([...Object.keys(lv),...Object.keys(rv)])){
    const a=lv[kk],c=rv[kk],z=bo[kk];o[kk]=same(a,z)?c:(same(c,z)?a:c);if(o[kk]===undefined)delete o[kk]}
   out[k]=o;
  }else out[k]=same(lv,bv)?rv:(same(rv,bv)?lv:rv);
  if(out[k]===undefined)delete out[k];
 }
 return out;
}
function applyLocal(d){
 silentImport=true;
 try{bacPut(d);pokPut(d.pkb);
  if(d.look)setRemoteLook(d.look);setPerfil(d.perfil);if(d.cfg)setRemoteCfg(d.cfg);pkApply(d);
  all();save();flushSave();
 }finally{silentImport=false}
}
function markSynced(d,rev){
 base={hash:hash(d),revision:rev,offlineDirty:false};saveMeta();try{localStorage.setItem(BASED,JSON.stringify(d))}catch(_){}
 if(d.look)setRemoteLook(d.look);if(!MOBILE){lookBase=sig(curLook());try{localStorage.setItem(LOOKB,lookBase)}catch(_){}}
 if(d.cfg)setRemoteCfg(d.cfg);setCfgBase(sig(curCfg()));
 pending=false;connected=true;remoteHash=base.hash;
 setStatus(auto?'sincronizado':'conectado (manual)','ok',`Revisão na nuvem: ${rev}. Dados deste aparelho salvos.`);
}
function ensureBackup(reason,state){
 try{localStorage.setItem(BACKUP,JSON.stringify({reason,created:new Date().toISOString(),state:clone(state)}));return true}
 catch(_){setStatus('sem espaço para backup','bad','Libere espaço ou exporte os dados antes de sincronizar.');return false}
}
function importState(data,rev){
 if(!valid(data))return false;
 silentImport=true;
 try{
  bacPut(data);pokPut(data.pkb);
  setRemoteLook(data.look);setPerfil(data.perfil);if(data.cfg)setRemoteCfg(data.cfg);pkApply(data);
  all();save();flushSave();markSynced(clone(data),rev);if(hash(extract())!==base.hash)queued=true;return true; // base = o que está na nuvem; o que só existe aqui (ex.: configurações deste tipo de aparelho) sobe em seguida
 }finally{silentImport=false}
}
const offline=()=>{
 connected=false;
 if(base.hash&&hash(extract())!==base.hash){base.offlineDirty=true;saveMeta();pending=true}
 setStatus(pending||base.offlineDirty?'offline · alterações guardadas aqui':'offline · usando os dados deste aparelho','bad',
   'Pode continuar usando normalmente. Quando a internet voltar, envia sozinho (ou pede para você escolher se a nuvem também mudou).');
};
const review=reason=>{pending=true;setStatus('escolha qual versão manter','bad',reason||'Use Enviar ou Receber logo abaixo. Nada é substituído sem você escolher.')};
const lostSession=()=>{connected=false;setStatus('entre de novo','bad','A sessão expirou. Entre com seu usuário e senha.');showLogin()};

/* v53cy: mudança de configuração vinda de outro aparelho aplica sozinha assim que você para de mexer (4 s sem clicar/digitar,
   sem campo em edição nem janela aberta) — antes só aplicava ao voltar para a aba, e se a aba já estava aberta precisava F5 */
let ultimoUso=0,querCheio=false;
['pointerdown','keydown','wheel','touchstart','input'].forEach(ev=>addEventListener(ev,()=>{ultimoUso=Date.now()},{passive:true,capture:true}));
const livre=()=>Date.now()-ultimoUso>4000&&!document.querySelector('dialog[open],.modal.open,#nvCod')&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')&&!(document.activeElement&&document.activeElement.isContentEditable);
async function reconcile(modo){
 if(!sess)return;
 if(busy){if(modo!=='tick')querCheio=true;return}
 if(modo!=='tick')querCheio=false;
 busy=true;if(!lastLabel.startsWith('offline'))setStatus(connected?lastLabel:'conectando…',connected?'ok':'muted');
 try{
  const result=await request('state');
  if(result.status===401){lostSession();return}
  if(result.status!==200)throw new Error('nuvem inacessível');
  connected=true;remoteHash=result.data?hash(result.data):'';
  setRemoteLook(result.data?.look);
  if(result.data){setRemoteCfg(result.data.cfg);if(followCfg(modo!=='tick'||livre()))return}
  if(followLook())return;
  const local=extract(),localHash=hash(local);
  if(result.data===null){
   if(!auto){review('A nuvem está vazia. Use “Enviar este aparelho para a nuvem” para começar.');return}
   if(base.hash&&localHash!==base.hash){review('A nuvem está vazia, mas há alterações aqui. Confirme o envio.');return}
   const post=await request('initialize',{data:local});
   if(post.status===200){markSynced(local,post.revision);return}
   review('A nuvem foi atualizada durante a conexão. Clique em Verificar agora.');return;
  }
  if(!valid(result.data)){review('Os dados da nuvem vieram inválidos; os deste aparelho foram preservados.');return}
  if(localHash===remoteHash){markSynced(local,result.revision);return}
  if(!auto){review('Sincronização automática desligada neste aparelho.');return}
  /* automático: junta as mudanças dos dois lados registro por registro (nada é perdido sem necessidade) */
  const localChanged=!base.hash||localHash!==base.hash,serverChanged=!base.hash||remoteHash!==base.hash;
  if(!localChanged||(!base.hash&&!hasRecords(local))){ // só a nuvem mudou (ou aparelho novo): recebe
   if(base.hash&&!ensureBackup('atualização-automática-da-nuvem',S))return;
   importState(result.data,result.revision);return;
  }
  let next=local;
  if(serverChanged){
   const bd=getJSON(BASED,null),b=base.hash&&bd&&hash(bd)===base.hash?bd:null;
   next=merge3(b,local,result.data);
   if(hash(next)===remoteHash){if(!ensureBackup('antes-de-juntar',S))return;importState(result.data,result.revision);return}
   if(!ensureBackup('antes-de-juntar',S))return;
   applyLocal(next);next=extract();
  }
  sending=true;
  const response=await request('state',{revision:result.revision,data:next});
  if(response.status===200){markSynced(next,response.revision);return}
  if(response.status===401){lostSession();return}
  if(response.status===409){queued=true;return} // outro aparelho gravou no meio: tenta de novo em seguida
  offline();
 }catch(e){if(!sess)lostSession();else offline()}
 finally{sending=false;busy=false;setStatus(lastLabel,connected?(pending?'bad':'ok'):'bad',controls.detail?.textContent||'');if(queued||querCheio){const m=querCheio?'cheio':'tick';queued=false;querCheio=false;setTimeout(()=>reconcile(m),180)}}
}
function schedule(){clearTimeout(reconnectTimer);reconnectTimer=setTimeout(()=>{if(busy){queued=true;return}reconcile('tick')},1200)}
window.addEventListener('banca:save',()=>{
 if(silentImport||sending||!sess)return;
 if(base.hash&&hash(extract())===base.hash)return;
 if(!base.hash){if(connected&&auto&&!pending)schedule();return} // ainda sem 1ª sincronização: a conexão decide
 if(!connected){if(busy){queued=true;return}base.offlineDirty=true;saveMeta();pending=true;offline();return}
 if(auto)schedule();else review('Alterações aguardando você escolher.');
});
async function perform(direction){
 if(busy||!sess)return;
 busy=true;setStatus('verificando a nuvem…','muted');
 try{
  const response=await request('state');
  if(response.status===401){lostSession();return}
  if(response.status!==200)throw new Error('nuvem indisponível');
  const local=extract(),localHash=hash(local),server=response.data;
  if(direction==='push'){
   const target=server&&valid(server)?server:null;
   if(target&&hash(target)===localHash){markSynced(local,response.revision);return}
   if(!window.confirm('ENVIAR ESTE APARELHO → NUVEM: os dados da nuvem serão SUBSTITUÍDOS pelos deste aparelho. Continuar?'))return;
   if(target&&!ensureBackup('dados-da-nuvem-antes-de-substituir',target))return;
   const result=await request(target?'state':'initialize',target?{revision:response.revision,data:local}:{data:local});
   if(result.status===200){markSynced(local,result.revision);return}
   review('A nuvem mudou antes de concluir o envio. Nenhum registro foi apagado.');return;
  }
  if(!server||!valid(server)){review('A nuvem ainda não tem dados para receber.');return}
  if(hash(server)===localHash){markSynced(local,response.revision);return}
  if(!window.confirm('RECEBER NUVEM → ESTE APARELHO: os registros deste aparelho serão SUBSTITUÍDOS pelos da nuvem. Continuar?'))return;
  if(!ensureBackup('dados-locais-antes-de-receber',S))return;
  importState(server,response.revision);
 }catch(_){if(!sess)lostSession();else offline()}
 finally{busy=false;setStatus(lastLabel,connected?(pending?'bad':'ok'):'bad',controls.detail?.textContent||'')}
}
function exportBackup(){
 const data={exported:new Date().toISOString(),data:extract(),state:clone(S),base};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='controle-banca-copia-local-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
}
async function logout(){
 if(!sess)return;
 const unsynced=!connected||pending||(base.hash&&hash(extract())!==base.hash);
 if(!window.confirm((unsynced?'ATENÇÃO: há alterações que ainda não foram para a nuvem e serão perdidas.\n\n':'')+'Sair da conta? Os dados deste aparelho serão apagados daqui (continuam na nuvem).'))return;
 try{flushSave()}catch(_){}
 try{await authCall('logout',{},sess.access)}catch(_){}
 try{localStorage.clear()}catch(_){}
 location.reload();
}
controls.auto?.addEventListener('change',e=>{auto=!!e.target.checked;localStorage.setItem(PREF,JSON.stringify(auto));
 if(auto&&!pending&&connected)schedule();else setStatus(auto?'automático ligado':'automático pausado',connected?'ok':'bad');
});
controls.refresh?.addEventListener('click',()=>reconcile());
controls.push?.addEventListener('click',()=>perform('push'));
controls.pull?.addEventListener('click',()=>perform('pull'));
controls.export?.addEventListener('click',exportBackup);
controls.pair?.addEventListener('click',logout);
/* ---------- perfil: bolinha com foto no topo + menu (foto, trocar senha, sair) ---------- */
const PERFIL='banca-nuvem-perfil-v1';
let perfil=getJSON(PERFIL,null);
const setPerfil=p=>{perfil=p&&typeof p==='object'&&typeof p.foto==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(p.foto)&&p.foto.length<200000?{foto:p.foto}:null;
 try{perfil?localStorage.setItem(PERFIL,JSON.stringify(perfil)):localStorage.removeItem(PERFIL)}catch(_){};pintaPerfil()};
const pf=document.createElement('div');pf.id='nvPerfil';
pf.innerHTML=`<button type="button" class="nv-av" aria-haspopup="true" aria-expanded="false" aria-label="Meu perfil"><i></i></button>
<div class="nv-menu" role="menu" hidden>
 <div class="nv-head"><button type="button" class="nv-av nv-big" data-a="foto" title="Trocar foto"><i></i><em aria-hidden="true">📷</em></button>
  <div><strong class="nv-nome"></strong><small class="nv-st"></small></div></div>
 <button type="button" role="menuitem" data-conta="1" data-a="foto"><span>📷</span>Trocar foto</button>
 <button type="button" role="menuitem" data-a="semfoto" class="nv-semfoto"><span>🧹</span>Tirar foto</button>
 <button type="button" role="menuitem" data-conta="1" data-a="senha"><span>🔑</span>Trocar senha</button>
 <form class="nv-senha" hidden>
  <input type="password" class="nv-s0" autocomplete="current-password" placeholder="Senha atual" required>
  <input type="password" class="nv-s1" autocomplete="new-password" placeholder="Nova senha (8+)" required>
  <input type="password" class="nv-s2" autocomplete="new-password" placeholder="Repita a nova senha" required>
  <button type="submit" class="nv-ok">Salvar nova senha</button><p class="nv-msg" role="status"></p>
 </form>
 <button type="button" role="menuitem" data-a="v-criar" data-visi="1"><span>✨</span>Criar conta (seus registros vão junto)</button>
 <button type="button" role="menuitem" data-a="v-entrar" data-visi="1"><span>🔑</span>Entrar na minha conta</button>
 <button type="button" role="menuitem" data-a="v-sair" data-visi="1" class="nv-out"><span>⏻</span>Sair do modo visitante</button>
 <button type="button" role="menuitem" data-a="codigo" class="nv-rec"><span>🗝️</span>Novo código de recuperação</button>
 <button type="button" role="menuitem" data-conta="1" data-a="sair" class="nv-out"><span>⏻</span>Sair da conta</button>
 <button type="button" role="menuitem" data-a="excluir" class="nv-out nv-del"><span>🗑</span>Excluir minha conta</button>
 <form class="nv-senha nv-delf" hidden>
  <p class="nv-aviso">Isso apaga a conta e <b>todos</b> os registros dela, para sempre. Digite sua senha para confirmar.</p>
  <input type="password" class="nv-d0" autocomplete="current-password" placeholder="Sua senha" required>
  <button type="submit" class="nv-ok nv-okdel">Excluir para sempre</button><p class="nv-msg nv-dmsg" role="status"></p>
 </form>
</div><input type="file" accept="image/*" hidden>`;
const $menu=pf.querySelector('.nv-menu'),$av=pf.querySelector('.nv-av'),$file=pf.querySelector('input[type=file]'),$sf=pf.querySelector('.nv-senha'),$msg=pf.querySelector('.nv-msg');
function pintaPerfil(){
 const ini=visitante&&!sess?'👀':(sess&&sess.nome?sess.nome[0]:'?').toUpperCase();
 pf.querySelectorAll('.nv-av i').forEach(i=>{i.textContent=perfil?'':ini;i.style.backgroundImage=perfil?`url("${perfil.foto}")`:''});
 const vis=visitante&&!sess;
 pf.querySelector('.nv-nome').textContent=vis?'Visitante':sess&&sess.nome?sess.nome:'';
 pf.querySelector('.nv-semfoto').hidden=!perfil||vis;pf.hidden=!sess&&!vis;
 pf.querySelector('.nv-rec').hidden=!REC||vis;pf.querySelector('.nv-del').hidden=!REC||vis;
 pf.querySelectorAll('[data-conta]').forEach(b=>{b.hidden=vis});pf.querySelectorAll('[data-visi]').forEach(b=>{b.hidden=!vis});
 pf.querySelector('.nv-big em').hidden=vis;
 pf.dataset.st=indicator.dataset.ok==='1'?'ok':indicator.dataset.bad==='1'?'bad':'';
 pf.querySelector('.nv-st').textContent=lastLabel;
}
const abre=v=>{$menu.hidden=!v;$av.setAttribute('aria-expanded',v?'true':'false');if(v){pintaPerfil()}else{$sf.hidden=true;$msg.textContent='';$df.hidden=true}};
$av.addEventListener('click',e=>{e.stopPropagation();abre($menu.hidden)});
document.addEventListener('click',e=>{if(!$menu.hidden&&!pf.contains(e.target))abre(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$menu.hidden)abre(false)});
const doSync=()=>{try{save();flushSave()}catch(_){}};
$menu.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
 if(visitante&&!sess){abre(false);
  if(a==='v-criar'){modo('criar');showLogin()}
  else if(a==='v-entrar'){modo('entrar');showLogin()}
  else if(a==='v-sair'){if(window.confirm('Sair do modo visitante? Os registros feitos aqui como visitante serão apagados deste aparelho.')){try{localStorage.clear()}catch(_){}location.reload()}}
  return}
 if(a==='foto')$file.click();
 else if(a==='semfoto'){setPerfil(null);doSync()}
 else if(a==='senha'){$sf.hidden=!$sf.hidden;$msg.textContent='';if(!$sf.hidden)$sf.querySelector('.nv-s0').focus()}
 else if(a==='sair'){abre(false);logout()}
 else if(a==='codigo'){abre(false);gravaCodigoNovo('Seu novo código de recuperação').catch(err=>{try{toast('Não deu para criar o código agora. Confira a internet e tente de novo.')}catch(_){}})}
 else if(a==='excluir'){$df.hidden=!$df.hidden;$df.querySelector('.nv-dmsg').textContent='';if(!$df.hidden)$df.querySelector('.nv-d0').focus()}
});
const $df=pf.querySelector('.nv-delf');
$df.addEventListener('submit',async e=>{e.preventDefault();
 const s=$df.querySelector('.nv-d0').value,m=$df.querySelector('.nv-dmsg'),b=$df.querySelector('.nv-okdel');
 if(!s){m.textContent='Digite sua senha.';return}
 b.disabled=true;m.textContent='Excluindo…';
 try{
  const j=await authCall('token?grant_type=password',{email:toEmail(sess.nome),password:s}); // confere a senha
  await rpc('excluir_minha_conta',{},j.access_token);
  sess=null;saveSess();try{localStorage.clear()}catch(_){}
  location.reload();
 }catch(err){m.textContent=err instanceof AuthError&&(err.code==='invalid_credentials'||err.code==='invalid_grant')?'Senha incorreta.':'Não deu para excluir agora. Tente de novo.'}
 finally{b.disabled=false}
});
$file.addEventListener('change',()=>{const f=$file.files[0];$file.value='';if(!f)return;
 const url=URL.createObjectURL(f),img=new Image();
 img.onload=()=>{const n=192,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),m=Math.min(img.width,img.height);
  x.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,n,n);URL.revokeObjectURL(url);
  setPerfil({foto:c.toDataURL('image/jpeg',.85)});doSync()};
 img.onerror=()=>{URL.revokeObjectURL(url);try{toast('Não consegui abrir essa imagem.')}catch(_){}};img.src=url});
$sf.addEventListener('submit',async e=>{e.preventDefault();
 const s0=$sf.querySelector('.nv-s0').value,s1=$sf.querySelector('.nv-s1').value,s2=$sf.querySelector('.nv-s2').value,ok=$sf.querySelector('.nv-ok');
 $msg.dataset.ok='0';
 if(s1.length<8){$msg.textContent='A nova senha precisa de 8+ caracteres.';return}
 if(s1!==s2){$msg.textContent='As novas senhas não são iguais.';return}
 ok.disabled=true;$msg.textContent='Salvando…';
 try{
  await authCall('token?grant_type=password',{email:toEmail(sess.nome),password:s0}); // confere a senha atual
  const t=await accessToken();
  const res=await fetch(API+'/auth/v1/user',{method:'PUT',headers:{apikey:C.chave,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({password:s1}),cache:'no-store'});
  let j={};try{j=await res.json()}catch(_){}
  if(!res.ok)throw new AuthError(j.error_code||j.code||('http_'+res.status),res.status);
  $sf.reset();$msg.dataset.ok='1';$msg.textContent='✓ Senha trocada!';
 }catch(err){$msg.textContent=err instanceof AuthError?(err.code==='invalid_credentials'||err.code==='invalid_grant'?'Senha atual incorreta.':err.code==='same_password'?'A nova senha é igual à atual.':(MSG[err.code]||'Não deu ('+err.code+').')):'Sem conexão com a nuvem.'}
 finally{ok.disabled=false}
});
{const spot=MOBILE&&document.getElementById('mobileSettings');if(spot)spot.before(pf);else (document.querySelector('.content > .top')||document.querySelector('.top')||document.body).append(pf)}
const syncSair=pintaPerfil;

/* ---------- tela de login ---------- */
const css=document.createElement('style');
css.textContent=`
html[data-auth=out] body>*:not(#nvLogin){visibility:hidden!important}
#lan-status:not(#k1){display:none!important}
#nvLogin{position:fixed;inset:0;z-index:2147483000;display:none;place-items:center;padding:20px;font-family:Inter,Poppins,system-ui,sans-serif;color:#eef2f8;
 background:radial-gradient(1200px 700px at 15% 10%,#1d3b6b 0,transparent 60%),radial-gradient(900px 600px at 90% 90%,#4b1d5e 0,transparent 55%),#0b1018}
html[data-auth=out] #nvLogin{display:grid}
#nvLogin .nv-card{width:min(380px,100%);padding:30px 26px 24px;border-radius:28px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);
 box-shadow:0 30px 80px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);animation:nvIn .45s cubic-bezier(.2,.8,.2,1)}
@keyframes nvIn{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
#nvLogin .nv-logo{display:block;width:84px;height:84px;margin:0 auto 14px;border-radius:20px;object-fit:cover;
 filter:drop-shadow(0 12px 26px rgba(0,0,0,.45)) drop-shadow(0 0 18px rgba(255,210,94,.25));animation:nvLogo .6s cubic-bezier(.2,.8,.2,1) both}
@keyframes nvLogo{from{opacity:0;transform:scale(.85) rotate(-6deg)}to{opacity:1;transform:none}}
#nvLogin h1{margin:0;text-align:center;font-size:22px;font-weight:700;letter-spacing:.2px}
#nvLogin .nv-sub{margin:4px 0 20px;text-align:center;font-size:13px;opacity:.65}
#nvLogin label{display:block;margin:0 0 12px}
#nvLogin .nv-f{position:relative}
#nvLogin .nv-f>i{position:absolute;left:14px;top:50%;transform:translateY(-50%);font-style:normal;opacity:.7;pointer-events:none}
#nvLogin input{width:100%;box-sizing:border-box;height:50px;padding:0 46px 0 42px;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.28);color:inherit;font:inherit;font-size:16px;outline:none;transition:border-color .2s,box-shadow .2s}
#nvLogin input:focus{border-color:#7aa7ff;box-shadow:0 0 0 4px rgba(122,167,255,.18)}
#nvLogin .nv-eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:36px;height:36px;border:0;border-radius:12px;background:transparent;color:inherit;font-size:17px;cursor:pointer;opacity:.75}
#nvLogin .nv-go{width:100%;height:52px;margin-top:6px;border:0;border-radius:18px;font:inherit;font-size:16px;font-weight:700;color:#141414;cursor:pointer;
 background:linear-gradient(135deg,#ffd76a,#ff9a5a);box-shadow:0 10px 26px rgba(255,154,90,.35);transition:transform .15s,filter .2s}
#nvLogin .nv-go:hover{filter:brightness(1.06)}#nvLogin .nv-go:active{transform:translateY(1px)}#nvLogin .nv-go[disabled]{opacity:.6;cursor:wait}
#nvLogin .nv-err{min-height:20px;margin:10px 0 0;text-align:center;font-size:13px;color:#ff8a8a}
#nvLogin .nv-swap{display:block;margin:12px auto 0;border:0;background:none;color:#9fc0ff;font:inherit;font-size:13px;cursor:pointer}
#nvLogin .nv-only-new{display:none}#nvLogin[data-new="1"] .nv-only-new{display:block}
#nvPerfil{position:relative;display:inline-flex;align-items:center;margin-left:auto;flex:none}
#nvPerfil[hidden]{display:none!important}
#nvPerfil .nv-menu button:not(#k1):not(#k2){animation:none!important;transform:none!important;translate:none!important}
#nvPerfil .nv-av:not(#k1):not(#k2){width:38px!important;height:38px!important;min-width:38px!important;max-width:none!important;min-height:0!important;max-height:none!important;flex:none!important;aspect-ratio:1;line-height:1!important;font-size:0}
#nvPerfil .nv-av.nv-big:not(#k1):not(#k2):not(#k3){width:58px!important;height:58px!important;min-width:58px!important}
#nvPerfil .nv-menu>button:not(#k1):not(#k2):not(#k3){justify-content:flex-start!important;height:auto!important}
#nvPerfil .nv-menu *{box-sizing:border-box}
#nvPerfil .nv-senha input:not(#k1){width:100%!important;max-width:100%!important;margin:0!important}
#nvPerfil .nv-senha .nv-ok:not(#k1):not(#k2):not(#k3){width:100%!important;justify-content:center!important;box-shadow:none!important}
#nvPerfil .nv-av:not(#k1):not(#k2){position:relative;width:38px;height:38px;min-height:0;padding:2px!important;border-radius:50%!important;border:0!important;cursor:pointer;
 background:rgba(255,255,255,.16)!important;box-shadow:0 4px 14px rgba(0,0,0,.35)!important}
/* foto do perfil: sem anel colorido; no hover só cresce um pouco, liso (ida rápida, volta suave) */
@layer banca-v53{html #nvPerfil .nv-av:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12),html #nvPerfil .nv-av:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12):is(:hover,:active,:focus-visible,.k-hov,[aria-expanded=true]){background:rgba(255,255,255,.14)!important;border:0!important;outline:none!important;filter:none!important;box-shadow:0 4px 14px rgba(0,0,0,.35)!important}html #nvPerfil>.nv-av:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12){scale:1;transition:scale .6s cubic-bezier(.33,1,.68,1),box-shadow .4s ease!important}html #nvPerfil>.nv-av:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12):is(:hover,[aria-expanded=true]){scale:1.1!important;transition:scale .22s cubic-bezier(.2,.8,.3,1),box-shadow .25s ease!important}html #nvPerfil>.nv-av:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12):active{scale:1.04!important}}
#nvPerfil .nv-av i{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;font-style:normal;font-weight:700;font-size:15px;color:#fff;
 background:#1b2433 center/cover no-repeat;border:2px solid #0e141d;box-sizing:border-box}
#nvPerfil>.nv-av::after{content:"";position:absolute;right:0;bottom:0;width:10px;height:10px;border-radius:50%;background:#8a94a6;border:2px solid #0e141d}
#nvPerfil[data-st=ok]>.nv-av::after{background:#3ddc84}#nvPerfil[data-st=bad]>.nv-av::after{background:#ffb347}
#nvPerfil .nv-menu{position:absolute;right:0;top:calc(100% + 10px);z-index:100000;width:250px;padding:12px;border-radius:22px;color:#eef2f8;
 background:rgba(20,26,38,.92);border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 60px rgba(0,0,0,.5);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
 animation:nvMenu .22s cubic-bezier(.2,.8,.2,1);transform-origin:top right;font-family:Inter,Poppins,system-ui,sans-serif}
@keyframes nvMenu{from{opacity:0;transform:translateY(-6px) scale(.97)}to{opacity:1;transform:none}}
#nvPerfil .nv-menu[hidden]{display:none}
#nvPerfil .nv-head{display:flex;align-items:center;gap:12px;padding:4px 4px 12px;margin-bottom:6px;border-bottom:1px solid rgba(255,255,255,.08)}
#nvPerfil .nv-av.nv-big:not(#k1):not(#k2){width:58px;height:58px;flex:none}
#nvPerfil .nv-big i{font-size:22px}
#nvPerfil .nv-big em{position:absolute;right:-2px;bottom:-2px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-style:normal;background:#2a3446;border:2px solid #141a26}
#nvPerfil .nv-head strong{display:block;font-size:16px}
#nvPerfil .nv-head small{display:block;font-size:12px;opacity:.65;margin-top:2px}
#nvPerfil .nv-menu>button:not(#k1):not(#k2){display:flex;align-items:center;gap:10px;width:100%;min-height:40px;padding:8px 10px!important;margin:2px 0;border:0!important;border-radius:14px!important;
 background:transparent!important;color:inherit!important;font:inherit;font-size:14px!important;text-align:left;cursor:pointer;box-shadow:none!important}
#nvPerfil .nv-menu>button:not(#k1):not(#k2):hover{background:rgba(255,255,255,.08)!important}
#nvPerfil .nv-menu>button[hidden]{display:none!important}
#nvPerfil .nv-menu>button span{display:grid;place-items:center;width:28px;height:28px;border-radius:10px;background:rgba(255,255,255,.07);font-size:14px}
#nvPerfil .nv-menu>button.nv-out:not(#k1):not(#k2){color:#ff9a9a!important}
#nvPerfil .nv-senha{display:grid;gap:7px;padding:6px 4px 8px}#nvPerfil .nv-senha[hidden]{display:none}
#nvPerfil .nv-senha input{height:38px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.3);color:inherit;font:inherit;font-size:14px;outline:none}
#nvPerfil .nv-senha input:focus{border-color:#7aa7ff}
#nvPerfil .nv-senha .nv-ok:not(#k1):not(#k2){height:38px;border:0!important;border-radius:12px!important;font-weight:700;color:#141414!important;background:linear-gradient(135deg,#ffd76a,#ff9a5a)!important;cursor:pointer}
#nvPerfil .nv-msg{margin:0;font-size:12.5px;min-height:16px;color:#ff9a9a}#nvPerfil .nv-msg[data-ok="1"]{color:#7be3a4}
html[data-mobile-app="1"] #nvPerfil{margin:0 0 0 auto}
html[data-mobile-app="1"] #nvPerfil .nv-av:not(#k1):not(#k2):not(#k3):not(.nv-big){width:40px!important;height:40px!important;min-width:40px!important}
html[data-mobile-app="1"] .mobile-masthead:has(#nvPerfil .nv-menu:not([hidden])){z-index:100000}
#nvLogin .nv-only-rec,#nvLogin .nv-rec-txt{display:none}#nvLogin[data-rec="1"] .nv-only-rec,#nvLogin[data-rec="1"] .nv-only-new{display:block}
#nvLogin[data-rec="1"] .nv-rec-txt{display:block;margin:-8px 0 16px;text-align:center;font-size:12.5px;opacity:.7}
#nvLogin .nv-vis{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:46px;margin-top:10px;border:1px solid rgba(255,255,255,.16);border-radius:16px;
 background:rgba(255,255,255,.05);color:inherit;font:inherit;font-size:14.5px;font-weight:600;cursor:pointer;transition:background .25s,border-color .25s,transform .25s}
#nvLogin .nv-vis:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.26);transform:translateY(-1px)}#nvLogin .nv-vis[hidden]{display:none}
#nvLogin .nv-vis small{font-weight:400;opacity:.6;font-size:12px}
#nvLogin .nv-forgot{display:block;margin:4px auto 0;border:0;background:none;color:inherit;opacity:.6;font:inherit;font-size:12.5px;cursor:pointer}
#nvLogin .nv-forgot:hover{opacity:.9}#nvLogin .nv-forgot[hidden]{display:none}
#nvLogin #nvCode{text-transform:uppercase;letter-spacing:2px}
#nvPerfil .nv-aviso{margin:0 0 2px;font-size:12.5px;line-height:1.4;opacity:.85}
#nvPerfil .nv-okdel:not(#k1):not(#k2):not(#k3){background:linear-gradient(135deg,#ff7a7a,#e0445a)!important;color:#fff!important}
#nvCod{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:20px;background:rgba(5,8,14,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
 font-family:Inter,Poppins,system-ui,sans-serif;color:#eef2f8;animation:nvFade .3s ease both}
@keyframes nvFade{from{opacity:0}to{opacity:1}}
#nvCod .nv-cc{width:min(400px,100%);padding:28px 24px 22px;border-radius:28px;text-align:center;background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.04)),#111824;
 border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px rgba(0,0,0,.5);animation:nvIn .45s cubic-bezier(.2,.8,.2,1)}
#nvCod .nv-ci{font-size:40px;line-height:1;margin-bottom:8px}
#nvCod h2{margin:0 0 8px;font-size:20px}#nvCod p{margin:0 0 16px;font-size:13.5px;line-height:1.45;opacity:.8}
#nvCod .nv-code{padding:16px 10px;border-radius:18px;background:rgba(0,0,0,.35);border:1px dashed rgba(255,210,94,.5);font:700 24px/1.2 ui-monospace,Consolas,monospace;letter-spacing:3px;color:#ffd76a;user-select:all;outline:none}
#nvCod .nv-cb{display:flex;gap:8px;margin:12px 0 14px}
#nvCod .nv-cb button{flex:1;height:42px;border:1px solid rgba(255,255,255,.14);border-radius:14px;background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:14px;cursor:pointer;transition:background .2s}
#nvCod .nv-cb button:hover{background:rgba(255,255,255,.12)}
#nvCod .nv-chk{display:flex;align-items:center;justify-content:center;gap:8px;font-size:13.5px;margin-bottom:12px;cursor:pointer}
#nvCod .nv-go{width:100%;height:50px;border:0;border-radius:18px;font:inherit;font-size:16px;font-weight:700;color:#141414;cursor:pointer;background:linear-gradient(135deg,#ffd76a,#ff9a5a)}
#nvCod.nv-dica .nv-cc{max-width:420px}
#nvCod .nv-i{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1.5px solid currentColor;font:700 12px/1 Georgia,serif;font-style:italic;vertical-align:-3px;color:#9fc0ff}
#nvCod .nv-path{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;margin:0 0 10px}
#nvCod .nv-path span{padding:7px 11px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);font-size:13px;font-weight:600}
#nvCod .nv-path span:last-child{background:rgba(255,215,106,.14);border-color:rgba(255,215,106,.4);color:#ffd76a}
#nvCod .nv-path i{opacity:.45;font-style:normal}
#nvCod .nv-mini{font-size:12.5px;opacity:.6;margin-bottom:14px}
#nvCod.nv-dica .nv-cb{margin:0 0 10px}
#nvCod .nv-go[disabled]{opacity:.45;cursor:not-allowed}
#nvLogin .nv-cfg{margin-top:14px;padding:10px 12px;border-radius:14px;background:rgba(255,180,80,.12);font-size:12.5px;line-height:1.4}
/* ---------- v53cw: tela de entrada profissional — mesa escura, fichas/dados 3D do próprio site (gl53), cartão sóbrio ---------- */
#nvLogin{padding:0;place-items:stretch;grid-template-columns:minmax(0,1.12fr) minmax(400px,.88fr);overflow:hidden;isolation:isolate;
 background:radial-gradient(90% 80% at 28% 55%,#10261e 0%,#0b1512 45%,transparent 75%),linear-gradient(180deg,#0b0f15,#080b10)}
#nvLogin::before{content:"";position:absolute;inset:-30%;z-index:-1;pointer-events:none;
 background:radial-gradient(35% 30% at 30% 40%,rgba(255,214,140,.07),transparent 70%),radial-gradient(30% 28% at 70% 70%,rgba(80,140,255,.05),transparent 70%);
 animation:nvLuz 38s ease-in-out infinite alternate}
@keyframes nvLuz{0%{transform:translate(0,0)}50%{transform:translate(6%,-4%)}100%{transform:translate(-5%,5%)}}
#nvLogin::after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:.35;
 background-image:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1.3px);background-size:26px 26px;
 -webkit-mask:linear-gradient(90deg,#000,transparent 60%);mask:linear-gradient(90deg,#000,transparent 60%)}
#nvLogin .nv-hero{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:28px;padding:48px 5vw;min-height:0;
 border-right:1px solid rgba(255,255,255,.05);animation:nvFadeH .9s ease both}
@keyframes nvFadeH{from{opacity:0}to{opacity:1}}
#nvLogin .nv-st3{position:relative;width:min(560px,40vw,62vh);aspect-ratio:1}
#nvLogin .nv-st3::before{content:"";position:absolute;left:8%;right:8%;bottom:6%;height:22%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.45),transparent);filter:blur(6px)}
#nvLogin .st53{position:absolute;inset:0;display:block}
#nvLogin .st53>canvas.gl53{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:2}
#nvLogin .o53{position:absolute;display:block;aspect-ratio:1;transform:translate(-50%,-50%) rotate(var(--r,0deg))}
#nvLogin .o53 .spr{position:absolute;inset:0;overflow:hidden}
#nvLogin .o53 .spr>img{display:block;height:100%;width:auto;max-width:none;transform:translate3d(0,0,0);animation:s3dflip 9s step-end var(--d,0s) infinite}
#nvLogin .o53.die .spr>img{animation-name:s3droll;animation-duration:11s}
#nvLogin .o53::after{content:"";position:absolute;left:18%;right:18%;bottom:-5%;height:12%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.5),rgba(0,0,0,.18) 60%,transparent);filter:blur(1.5px);z-index:-1}
#nvLogin .st53:has(>canvas.gl53) .spr{visibility:hidden}
#nvLogin .st53:not(:has(>canvas.gl53)) .o53{animation:nvBob 6.5s ease-in-out var(--d,0s) infinite}
@keyframes nvBob{0%,100%{translate:0 0}50%{translate:0 -3%}}
#nvLogin .nv-brand{max-width:460px;text-align:center}
#nvLogin .nv-brand strong{display:block;font-size:clamp(24px,2.3vw,34px);font-weight:700;letter-spacing:-.4px;line-height:1.15;color:#f3f5f8}
#nvLogin .nv-brand span{display:block;margin-top:10px;font-size:14.5px;line-height:1.5;color:rgba(232,238,246,.58)}
#nvLogin .nv-side{display:grid;place-items:center;padding:32px 24px;min-height:0;overflow:auto;background:linear-gradient(180deg,rgba(255,255,255,.015),transparent)}
#nvLogin .nv-card{width:min(390px,100%);padding:34px 30px 26px;border-radius:24px;background:rgba(17,22,31,.9);border:1px solid rgba(255,255,255,.08);
 box-shadow:0 30px 70px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.05);backdrop-filter:none;-webkit-backdrop-filter:none;animation:nvCard .7s cubic-bezier(.16,1,.3,1) .1s backwards}
@keyframes nvCard{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
#nvLogin .nv-top{display:flex;align-items:center;gap:12px;margin-bottom:22px}
#nvLogin .nv-top .nv-logo{width:44px;height:44px;margin:0;border-radius:12px;filter:drop-shadow(0 6px 14px rgba(0,0,0,.4));animation:none}
#nvLogin .nv-top h1:not(#k1){margin:0;text-align:left;font-size:17px;font-weight:700;letter-spacing:0;color:#f3f5f8;background:none;-webkit-text-fill-color:currentColor}
#nvLogin .nv-top .nv-sub{margin:2px 0 0;text-align:left;font-size:13px;opacity:.6}
#nvLogin .nv-rec-txt{text-align:left!important;margin:-6px 0 16px!important}
#nvLogin label{margin:0 0 12px}
#nvLogin input{height:50px;border-radius:14px;background:#0c1017;border:1px solid #242b38;font-size:15.5px;transition:border-color .2s,box-shadow .25s,background .2s}
#nvLogin input:hover{border-color:#2f3848}
#nvLogin input:focus{border-color:#c9a24e;box-shadow:0 0 0 3px rgba(201,162,78,.16);background:#0d121a}
#nvLogin .nv-f>i{opacity:.55;transition:opacity .2s}#nvLogin .nv-f:focus-within>i{opacity:.95}
#nvLogin .nv-go{position:relative;height:50px;margin-top:8px;border-radius:14px;font-size:15.5px;font-weight:700;letter-spacing:.2px;color:#1b1408;
 background:linear-gradient(180deg,#ecc66d,#d3a245);box-shadow:0 10px 24px rgba(211,162,69,.22),inset 0 1px 0 rgba(255,255,255,.35);transition:filter .2s,transform .15s,box-shadow .25s}
#nvLogin .nv-go:hover{filter:brightness(1.05);box-shadow:0 14px 30px rgba(211,162,69,.3),inset 0 1px 0 rgba(255,255,255,.35)}
#nvLogin .nv-go:active{transform:translateY(1px)}
#nvLogin .nv-go[disabled]{color:transparent;opacity:1}
#nvLogin .nv-go[disabled]::after{content:"";position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:2.5px solid rgba(27,20,8,.25);border-top-color:#1b1408;animation:nvGira .7s linear infinite}
@keyframes nvGira{to{transform:rotate(360deg)}}
#nvLogin .nv-err{margin:10px 0 0;min-height:18px}
#nvLogin .nv-vis{height:46px;margin-top:6px;border-radius:14px;border-color:#262e3b;background:transparent;font-weight:600}
#nvLogin .nv-vis:hover{background:rgba(255,255,255,.04);border-color:#323b4b;transform:none}
#nvLogin .nv-swap{color:#d9b45e;font-weight:600}
/* v53cz: os efeitos de botão do site (crescer, ímã, afundar) mexiam no transform e tiravam o olho da senha do lugar.
   Na tela de entrada os botões ficam parados: o olho é centrado sem transform. Dentro da camada banca-v53 para ganhar das regras do site. */
@layer banca-v53{html #nvLogin button:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12),html #nvLogin button:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12):is(:hover,:active,:focus,:focus-visible,.ly53,.k-hov){transform:none!important;translate:none!important;scale:none!important;rotate:none!important;animation:none!important}
html #nvLogin .nv-eye:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12),html #nvLogin .nv-eye:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12):is(:hover,:active,:focus,:focus-visible,.ly53,.k-hov){position:absolute!important;top:0!important;bottom:0!important;right:8px!important;margin:auto 0!important;width:36px!important;height:36px!important;min-height:0!important;padding:0!important;border:0!important;border-radius:12px!important;box-shadow:none!important;filter:none!important;transition:opacity .2s,background-color .2s!important}
html #nvLogin .nv-eye:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12):is(:hover,:focus-visible){background:rgba(255,255,255,.06)!important;opacity:1!important}
html #nvLogin .nv-go:not(#k1):not(#k2):not(#k3):not(#k4):not(#k5):not(#k6):not(#k7):not(#k8):not(#k9):not(#k10):not(#k11):not(#k12):hover{filter:brightness(1.05)!important}}
#nvLogin :is(.nv-vis,.nv-swap,.nv-forgot,.nv-eye):not(#k1):not(#k2){box-shadow:none!important;outline:none;filter:none!important;animation:none}
#nvLogin :is(.nv-vis,.nv-swap,.nv-forgot):focus-visible{outline:2px solid rgba(217,180,94,.6)!important;outline-offset:2px}
#nvLogin .nv-foot{margin:18px 0 0;padding-top:14px;border-top:1px solid rgba(255,255,255,.06);text-align:center;font-size:11.5px;opacity:.45}
@media (max-width:900px){
 #nvLogin{grid-template-columns:1fr;grid-template-rows:auto 1fr;overflow:auto;background:radial-gradient(120% 60% at 50% 18%,#10261e 0%,#0b1512 45%,transparent 80%),linear-gradient(180deg,#0b0f15,#080b10)}
 #nvLogin::after{-webkit-mask:linear-gradient(180deg,#000,transparent 40%);mask:linear-gradient(180deg,#000,transparent 40%)}
 #nvLogin .nv-hero{padding:22px 20px 0;gap:6px;border-right:0}
 #nvLogin .nv-st3{width:min(260px,66vw,27vh)}
 #nvLogin .nv-brand{display:none}
 #nvLogin .nv-side{place-items:start center;padding:18px 16px 28px}
 #nvLogin .nv-card{padding:26px 20px 20px;border-radius:22px}
}
@media (prefers-reduced-motion:reduce){#nvLogin::before,#nvLogin .o53,#nvLogin .o53 .spr>img{animation:none!important}}
`;
document.head.append(css);
const L=document.createElement('div');L.id='nvLogin';L.setAttribute('role','dialog');L.setAttribute('aria-modal','true');L.setAttribute('aria-label','Entrar');
L.innerHTML=`<div class="nv-hero" aria-hidden="true"><div class="nv-st3"><span class="st53"></span></div>
<div class="nv-brand"><strong>Sua banca, sob controle.</strong><span>Operações, metas e evolução em um só lugar, sincronizadas em todos os seus aparelhos.</span></div></div>
<div class="nv-side"><form class="nv-card" novalidate autocomplete="on">
<div class="nv-top"><img class="nv-logo" src="icon-192.png" alt="" aria-hidden="true"><div><h1></h1><p class="nv-sub">Entre para ver a sua banca</p></div></div><p class="nv-rec-txt">Use o código de recuperação que você guardou ao criar a conta.</p>
<label><span class="nv-f"><i>👤</i><input name="username" id="nvUser" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Usuário" required></span></label>
<label><span class="nv-f"><i>🔒</i><input name="password" id="nvPass" type="password" autocomplete="current-password" placeholder="Senha" required><button type="button" class="nv-eye" aria-label="Mostrar senha">👁</button></span></label>
<label class="nv-only-rec"><span class="nv-f"><i>🗝️</i><input id="nvCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Código de recuperação"></span></label>
<label class="nv-only-new"><span class="nv-f"><i>🔒</i><input id="nvPass2" type="password" autocomplete="new-password" placeholder="Repita a senha"></span></label>
<button class="nv-go" type="submit">Entrar</button>
<p class="nv-err" role="alert" aria-live="assertive"></p>
<button type="button" class="nv-vis" hidden>👀 Entrar como visitante <small>· sem conta</small></button>
<button type="button" class="nv-swap" hidden>Criar conta</button>
<button type="button" class="nv-forgot" hidden>Esqueci a senha</button>
<p class="nv-foot">🔒 Seus dados só são vistos por você</p>
</form></div>`;
L.querySelector('h1').textContent=C.nome||'Controle de Banca';
document.body.append(L);

/* v53cw: fichas, moeda e dados da tela de entrada — os mesmos objetos 3D do site (WebGL do gl53; sem placa de vídeo, a tira de quadros pronta) */
(()=>{
 const st=L.querySelector('.st53');
 const A=window.ART53||(typeof ART53!=='undefined'?ART53:null),img=sp=>{const b=A&&A.spr?A.spr(sp):'';return b?`<img src="data:image/webp;base64,${b}" alt="" decoding="async" draggable="false">`:''};
 const OBJ=MOBILE||matchMedia('(max-width:900px)').matches
  ?[['chip_red',40,46,40,-8,0],['chip_black',74,34,27,10,-2.6],['die_ivory',76,74,22,12,-1.2],['coin',20,24,18,6,-4],['chip_gold',22,76,24,-5,-5.5]]
  :[['chip_red',40,44,32,-8,0],['chip_black',72,28,23,10,-2.6],['chip_gold',66,68,26,-4,-5.2],['die_ivory',20,70,17,12,-1.2],['die_red',84,54,13,-14,-3.8],['coin',18,26,14,6,-4.4]];
 st.innerHTML=OBJ.map(([sp,x,y,w,r,d])=>`<i class="o53 s3d ${sp.split('_')[0]}" data-g="${sp}" style="left:${x}%;top:${y}%;width:${w}%;--r:${r}deg;--d:${d}s"><span class="spr">${img(sp)}</span></i>`).join('');
 const card=L.querySelector('.nv-card'),er=L.querySelector('.nv-err');
 new MutationObserver(()=>{if(er.textContent&&card.animate)card.animate([{translate:'0 0'},{translate:'-6px 0'},{translate:'5px 0'},{translate:'-3px 0'},{translate:'0 0'}],{duration:380,easing:'ease-out'})}).observe(er,{childList:true,characterData:true,subtree:true});
 try{if(window.ART53GL)ART53GL.refresh();else if(typeof ART53GL!=='undefined')ART53GL.refresh()}catch(_){}
})();
const $u=L.querySelector('#nvUser'),$p=L.querySelector('#nvPass'),$p2=L.querySelector('#nvPass2'),$go=L.querySelector('.nv-go'),$err=L.querySelector('.nv-err'),$swap=L.querySelector('.nv-swap');
if(!CFG_OK){const n=document.createElement('div');n.className='nv-cfg';n.textContent='⚙ Falta configurar a nuvem: preencha url e chave no config da nuvem e gere o site de novo.';L.querySelector('form').append(n)}
let isNew=false,isRec=false;
const $vis=L.querySelector('.nv-vis');
function entraVisitante(){visitante=true;try{localStorage.setItem(VIS,'1')}catch(_){}
 delete document.documentElement.dataset.auth;setStatus('visitante · dados só neste aparelho','muted','Sem conta: nada vai para a nuvem. Crie uma conta pela bolinha no topo para guardar na nuvem.');pintaPerfil()}
$vis.addEventListener('click',()=>{entraVisitante();avisoDepois()});
const $code=L.querySelector('#nvCode'),$forgot=L.querySelector('.nv-forgot'),$sub=L.querySelector('.nv-sub');
function modo(m){ // 'entrar' | 'criar' | 'recuperar'
 isNew=m==='criar';isRec=m==='recuperar';L.dataset.new=isNew?'1':'0';L.dataset.rec=isRec?'1':'0';$err.textContent='';
 $go.textContent=isNew?'Criar conta':isRec?'Criar senha nova':'Entrar';
 $swap.textContent=m==='entrar'?'Criar conta':'Já tenho conta';$swap.hidden=!(C.cadastro||m!=='entrar');
 $forgot.hidden=!REC||m!=='entrar';$vis.hidden=!VISOK||isRec;
 $vis.firstChild.textContent=visitante?'👀 Continuar como visitante ':'👀 Entrar como visitante ';
 $sub.textContent=isNew?'Crie sua conta: só usuário e senha':isRec?'Recuperar acesso':'Entre para ver a sua banca';
 $p.placeholder=isRec?'Nova senha (8+)':'Senha';$p2.placeholder=isRec?'Repita a nova senha':'Repita a senha';
 $p.autocomplete=isNew||isRec?'new-password':'current-password';
}
$swap.addEventListener('click',()=>modo(isNew||isRec?'entrar':'criar'));
$forgot.addEventListener('click',()=>{modo('recuperar');($u.value?$code:$u).focus()});
modo('entrar');
L.querySelector('.nv-eye').addEventListener('click',()=>{const t=$p.type==='password'?'text':'password';$p.type=t;$p2.type=t});
function showLogin(){document.documentElement.dataset.auth='out';setTimeout(()=>($u.value?$p:$u).focus(),60)}
const MSG={invalid_credentials:'Usuário ou senha incorretos.',invalid_grant:'Usuário ou senha incorretos.',user_already_exists:'Esse usuário já existe.',
 email_exists:'Esse usuário já existe.',signup_disabled:'Criação de contas desativada neste site.',weak_password:'Senha fraca: use pelo menos 8 caracteres, com letras e números.',
 over_request_rate_limit:'Muitas tentativas. Espere alguns minutos.',over_email_send_rate_limit:'Muitas tentativas. Espere alguns minutos.',
 email_address_invalid:'O Supabase recusou o domínio interno. Troque "dominio" no config e gere o site de novo.',email_not_confirmed:'Conta sem confirmação: desligue "Confirm email" no Supabase.'};
L.querySelector('form').addEventListener('submit',async e=>{
 e.preventDefault();$err.textContent='';
 if(!CFG_OK){$err.textContent='A nuvem ainda não foi configurada.';return}
 const u=$u.value.trim().toLowerCase(),p=$p.value;
 if(!userOk(u)){$err.textContent='Usuário: 3 a 30 letras minúsculas, números, ponto, - ou _.';return}
 if((isNew||isRec)&&p.length<8){$err.textContent='A senha precisa de pelo menos 8 caracteres.';return}
 if((isNew||isRec)&&p!==$p2.value){$err.textContent='As senhas não são iguais.';return}
 if(isRec&&normCod($code.value).length!==12){$err.textContent='O código tem 12 letras/números (ex.: ABCD-EFGH-JKMN).';return}
 if(!p){$err.textContent='Digite a senha.';return}
 $go.disabled=true;const prevUid=getJSON('banca-nuvem-ultimo-usuario-v1',null);
 let novoCod=null;
 try{
  if(isRec){
   novoCod=novoCodigo();
   const r=await rpc('recuperar_senha',{p_email:toEmail(u),p_codigo:normCod($code.value),p_senha:p,p_novo_codigo:normCod(novoCod)});
   if(!r||!r.ok){$err.textContent=r&&r.erro==='bloqueado'?'Muitas tentativas erradas. Espere 15 minutos.':r&&r.erro==='senha'?'A senha precisa de pelo menos 8 caracteres.':'Usuário ou código incorretos.';return}
  }
  const j=isNew?await authCall('signup',{email:toEmail(u),password:p,data:{usuario:u}}):await authCall('token?grant_type=password',{email:toEmail(u),password:p});
  if(!j.access_token){$err.textContent=MSG.email_not_confirmed;return}
  if(prevUid&&j.user&&prevUid!==j.user.id){ // outra conta neste navegador: começa limpo
   try{localStorage.clear()}catch(_){}
  }
  if(visitante){ // estava como visitante
   let leva=isNew;
   if(!isNew&&hasRecords(extract()))leva=window.confirm('Você tem registros feitos como visitante neste aparelho.\n\nOK = juntar esses registros à sua conta\nCancelar = descartar e abrir só a sua conta');
   visitante=false;
   if(!leva){keep(j,u);const keepS=localStorage.getItem(SESS);try{localStorage.clear();localStorage.setItem(SESS,keepS);localStorage.setItem('banca-nuvem-ultimo-usuario-v1',JSON.stringify(sess.uid))}catch(_){}location.reload();return}
  }
  try{localStorage.removeItem(VIS)}catch(_){}
  keep(j,u);try{localStorage.setItem('banca-nuvem-ultimo-usuario-v1',JSON.stringify(sess.uid))}catch(_){}
  if(prevUid&&prevUid!==sess.uid){location.reload();return}
  const criou=isNew;$p.value='';$p2.value='';$code.value='';modo('entrar');delete document.documentElement.dataset.auth;syncSair();
  if(novoCod)await mostraCodigo(novoCod,'Senha trocada! Este é seu código novo');
  else if(criou&&REC){try{await gravaCodigoNovo('Conta criada! Guarde seu código')}catch(_){try{toast('Não deu para criar o código de recuperação agora. Crie depois no seu perfil (bolinha no topo).')}catch(__){}}}
  pending=false;await reconcile();avisoDepois();
 }catch(err){
  $err.textContent=err instanceof AuthError?(MSG[err.code]||('Não deu para entrar ('+err.code+').')):'Sem conexão com a nuvem. Confira a internet.';
 }finally{$go.disabled=false}
});

/* ---------- aviso das dicas no primeiro acesso (site público) ---------- */
const AVD=!!(C.cadastro||VISOK);
let avisoAberto=false;
function avisoDicas(){
 if(!AVD||avisoAberto||typeof S==='undefined'||!S||!S.set||S.set.avDicas)return;
 if(document.documentElement.dataset.auth==='out'||document.getElementById('nvCod')){setTimeout(avisoDicas,800);return}
 avisoAberto=true;
 try{S.set.infoOn=1;S.set.avDicas=1;document.documentElement.dataset.info='1';save()}catch(_){}
 const d=document.createElement('div');d.id='nvCod';d.className='nv-dica';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
 d.innerHTML=`<div class="nv-cc"><div class="nv-ci" aria-hidden="true">💡</div><h2>As dicas estão ligadas</h2>
 <p>Os botões <b class="nv-i">i</b> espalhados pelo site explicam cada parte. Toque ou passe o mouse para ver.</p>
 <div class="nv-path"><span>⚙ Configurações</span><i>›</i><span>🧭 Menu e layout</span><i>›</i><span>Página</span><i>›</i><span>Botões de informação</span></div>
 <p class="nv-mini">É ali que você desliga (ou liga de novo) quando quiser.</p>
 <div class="nv-cb"><button type="button" data-c="off">Desligar dicas</button></div>
 <button type="button" class="nv-go" data-c="ok">Entendi</button></div>`;
 d.addEventListener('click',e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;
  if(c==='off'){const s=document.getElementById('sInfo');
   if(s){s.value='0';s.dispatchEvent(new Event('change',{bubbles:true}))}else{S.set.infoOn=0;document.documentElement.dataset.info='0';save()}
   try{toast('Dicas desligadas. Para ligar de novo: ⚙ Configurações › Menu e layout › Página.')}catch(_){}}
  d.remove();avisoAberto=false;try{flushSave()}catch(_){}});
 document.body.append(d);setTimeout(()=>d.querySelector('.nv-go').focus(),60);
}
const avisoDepois=()=>setTimeout(()=>{if(!document.hidden)avisoDicas();else addEventListener('visibilitychange',()=>avisoDicas(),{once:true})},1400);

/* ---------- início ---------- */
if(!sess){if(visitante){entraVisitante();avisoDepois()}else{setStatus('entre na sua conta','bad');showLogin()}}
else{setStatus('conectando…','muted');reconcile().finally(avisoDepois)}
setInterval(()=>{if(!document.hidden&&sess&&!busy)reconcile('tick')},6000);
window.addEventListener('focus',()=>{if(sess)reconcile()});
window.addEventListener('pageshow',()=>{if(sess)reconcile()});
window.addEventListener('online',()=>{if(sess)reconcile()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sess)reconcile()});
})();
