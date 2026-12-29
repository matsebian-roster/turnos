/* Matsebian Turnos fuera de Claude: mismo programa, con los datos en Supabase.
   window.MODO: 'panel' (dirección, entra con su cuenta), 'equipo' (empleados, correo y PIN) o 'fichar' (tableta, identificador y PIN).
   Las claves de aquí son públicas a propósito: quien decide qué ve cada uno es la base, no esta página. */
{
const URLB='https://whnnujuosdvrslkzssyv.supabase.co',KEY='sb_publishable_nYCliHDlC9ATBARKokkydQ_CWUXV5b9',M=window.MODO||'panel';
const ls={g(k){try{return JSON.parse(localStorage.getItem('mt_'+k))}catch{return null}},s(k,v){try{v==null?localStorage.removeItem('mt_'+k):localStorage.setItem('mt_'+k,JSON.stringify(v))}catch{}}};
const OP={'==':(a,b)=>a===b,'>=':(a,b)=>a>=b,'<=':(a,b)=>a<=b,'>':(a,b)=>a>b,'<':(a,b)=>a<b},cl=x=>structuredClone(x);
const err=(code,message)=>Object.assign(new Error(message||code),{code});
const api=async(a,b={})=>{let r;try{r=await fetch(URLB+'/functions/v1/api',{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({a,...b})})}catch{throw err('red','No hay conexión.')}const d=await r.json().catch(()=>({}));if(!r.ok)throw err(r.status===401?'sesion':'servidor',d.error||'No se ha podido completar.');return d};
const snapD=(id,d)=>({id,exists:d!=null,data:()=>d==null?undefined:cl(d),metadata:{fromCache:false}});
const WEB=window.WEB={modo:M};
let ns={};

if(M==='panel'){
 const sb=window.supabase.createClient(URLB,KEY,{auth:{storageKey:'mt_panel'}});WEB.sb=sb;
 const ck=(r)=>{if(r.error)throw err(r.error.code==='42501'?'not_granted':'servidor',r.error.message);return r.data};
 const consulta=(c,W=[],L=0)=>{const pide=async ids=>{let o=[];for(let i=0;;i+=500){let q=sb.from('docs').select('id,d').eq('c',c);if(ids)q=q.in('id',ids);for(const[f,,v]of W.filter(w=>w[1]==='=='))q=q.eq('d->>'+f,v);for(const[f,o2,v]of W)if(o2!=='==')q=q[{'>=':'gte','<=':'lte','>':'gt','<':'lt'}[o2]]('d->>'+f,v);const x=ck(await q.order('id').range(i,i+499));o.push(...x);if(x.length<500||(L&&o.length>=L))break}return L?o.slice(0,L):o};
  const S=m=>({docs:[...m].map(([id,d])=>snapD(id,d)),metadata:{fromCache:false}});
  return{where:(f,o,v)=>consulta(c,[...W,[f,o,v]],L),limit:n=>consulta(c,W,n),get:async()=>S(new Map((await pide()).map(r=>[r.id,r.d]))),
   onSnapshot:(fn,ko)=>{let m=new Map(),viva=true,pen=new Set(),tm=0;const todo=async()=>{try{m=new Map((await pide()).map(r=>[r.id,r.d]));if(viva)fn(S(m))}catch(e){ko?.(e)}};todo();
    const cambia=async()=>{tm=0;if(enV){tm=setTimeout(cambia,250);return}const ids=[...pen];pen=new Set();try{const r=await pide(ids);if(enV||pen.size){ids.forEach(i=>pen.add(i));tm=tm||setTimeout(cambia,250);return}ids.forEach(i=>m.delete(i));r.forEach(x=>m.set(x.id,x.d));if(viva)fn(S(m))}catch(e){ko?.(e)}};
    const o={c,avisa:id=>{pen.add(id);tm=tm||setTimeout(cambia,120)},todo};oyen.add(o);return()=>{viva=false;oyen.delete(o)}}}};
 const oyen=new Set();let enV=0;const esc1=async f=>{enV++;try{return await f()}finally{enV--}};
 const canal=()=>{let ya=0;sb.channel('docs').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{const r=p.new?.id?p.new:p.old;oyen.forEach(o=>o.c===r?.c&&o.avisa(r.id))}).subscribe(s=>{if(s==='SUBSCRIBED'){if(ya)oyen.forEach(o=>o.todo());ya=1}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-ult>3e5){ult=Date.now();oyen.forEach(o=>o.todo())}});let ult=Date.now()};
 const doc=ruta=>{const[c,id]=ruta.split('/');return{
  get:async()=>{const r=ck(await sb.from('docs').select('d').eq('c',c).eq('id',id).maybeSingle());return snapD(id,r?.d)},
  set:d=>esc1(async()=>{ck(await sb.from('docs').upsert({c,id,d,t:new Date().toISOString()}))}),
  update:d=>esc1(async()=>{if(!ck(await sb.rpc('doc_mezcla',{p_c:c,p_id:id,p_d:d})))throw err('invalid_argument','No existe')}),
  delete:()=>esc1(async()=>{ck(await sb.from('docs').delete().eq('c',c).eq('id',id))}),
  onSnapshot:(fn,ko)=>{const lee=async()=>{try{const r=ck(await sb.from('docs').select('d').eq('c',c).eq('id',id).maybeSingle());if(enV)return setTimeout(lee,250);fn(snapD(id,r?.d))}catch(e){ko?.(e)}};lee();const o={c,avisa:i=>i===id&&lee(),todo:lee};oyen.add(o);return()=>oyen.delete(o)}}};
 const db={collection:c=>consulta(c),doc};
 const URLS={};WEB.url=async aid=>{const u=URLS[aid];if(u&&u.t>Date.now())return u.u;const r=ck(await sb.storage.from('ficheros').createSignedUrl(aid,600));URLS[aid]={u:r.signedUrl,t:Date.now()+5e5};return r.signedUrl};
 const assets={upload:async b=>{const id=crypto.randomUUID();ck(await sb.storage.from('ficheros').upload(id,b,{contentType:b.type}));return{id,url:'/_blob/'+id,sizeBytes:b.size,contentType:b.type}},delete:async id=>{ck(await sb.storage.from('ficheros').remove([id]))}};
 /* entrada */
 const caja=h=>{let d=document.getElementById('webin');if(!d){d=document.createElement('div');d.id='webin';document.body.append(d)}d.innerHTML=h;return d},quita=()=>document.getElementById('webin')?.remove();
 const pide=()=>new Promise(ok=>{let alta=false;const pinta=(m='',mal=1)=>{const d=caja(`<form class="pan tidf"><h1>Matsebian Turnos</h1><p class="mut">${alta?'Crea tu contraseña. Solo funciona con un correo autorizado, y te llegará un mensaje para confirmarlo.':'Panel de dirección.'}</p><label class="f">Correo<input id="wem" type="email" autocomplete="username" required></label><label class="f">Contraseña<input id="wpw" type="password" autocomplete="${alta?'new-password':'current-password'}" minlength="10" required></label><p id="wer" class="${mal?'bad':'good'}" role="alert"></p><button class="b p gordo">${alta?'Crear contraseña':'Entrar'}</button><button type="button" class="b" id="wal">${alta?'Ya tengo contraseña':'Es la primera vez que entro'}</button></form>`);d.querySelector('#wer').textContent=m;d.querySelector('#wal').onclick=()=>{alta=!alta;pinta()};
   d.querySelector('form').onsubmit=async e=>{e.preventDefault();const email=d.querySelector('#wem').value.trim(),password=d.querySelector('#wpw').value,bt=d.querySelector('.gordo'),W=d.querySelector('#wer');bt.disabled=true;W.textContent='';
    if(alta){const{error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});alta=!!error;pinta(error?error.message:'Te hemos mandado un correo. Púlsalo para confirmar y luego entra aquí con tu contraseña.',!!error);return}
    const{error}=await sb.auth.signInWithPassword({email,password});if(error){W.textContent=/confirm/i.test(error.message)?'Falta confirmar el correo: abre el mensaje que te hemos mandado.':'El correo o la contraseña no son correctos.';bt.disabled=false;return}ok()}};pinta()});
 const lista=(async()=>{for(;;){const{data}=await sb.auth.getSession();if(!data.session)await pide();const s=(await sb.auth.getSession()).data.session;const{data:v,error}=await sb.rpc('soy_admin');if(!error&&v){WEB.yo=s.user;break}if(error&&!/JWT|permission/i.test(error.message)){await new Promise(o=>{const d=caja(`<div class="pan tidf"><h1>Sin conexión</h1><p>No se puede llegar a los datos.</p><button class="b p gordo">Reintentar</button></div>`);d.querySelector('button').onclick=o});continue}await sb.auth.signOut();await new Promise(o=>{const d=caja(`<div class="pan tidf"><h1>Sin permiso</h1><p>Esa cuenta no tiene acceso al panel.</p><button class="b p gordo">Usar otra cuenta</button></div>`);d.querySelector('button').onclick=o})}
  /* primera vez: traer la copia hecha desde Claude */
  if(!ck(await sb.from('docs').select('id').eq('c','cfg').eq('id','main').maybeSingle()))await new Promise(o=>{const d=caja(`<div class="pan tidf"><h1>Traer los datos</h1><p>La base está vacía. Elige el archivo «copia Matsebian Turnos» que descargas en la app de Claude, en Exportaciones.</p><label class="f">Copia<input id="wco" type="file" accept=".json,application/json"></label><p id="wer" class="bad" role="alert"></p><progress id="wpr" hidden style="width:100%"></progress></div>`);d.querySelector('#wco').onchange=async e=>{const W=d.querySelector('#wer'),P=d.querySelector('#wpr');try{const j=JSON.parse(await e.target.files[0].text());if(j.tipo!=='matsebian-turnos'||!Array.isArray(j.docs)||!j.docs.some(x=>x.c==='cfg'))throw new Error('Ese archivo no es una copia de Matsebian Turnos.');const X=j.docs.filter(x=>x.c!=='fotos').sort((a,b)=>(a.c==='cfg')-(b.c==='cfg'));P.hidden=false;P.max=X.length;let l=[],n=0,z=0;const manda=async()=>{if(l.length)ck(await sb.from('docs').upsert(l));n+=l.length;P.value=n;l=[];z=0};W.textContent='';for(const x of X){if(x.c==='cfg')await manda();const t=JSON.stringify(x.d).length;if(z+t>9e5||l.length>=40)await manda();l.push({c:x.c,id:x.id,d:x.d});z+=t}await manda();o()}catch(x){W.textContent=x.message;P.hidden=true;e.target.value=''}}});
  quita();canal();return db})();
 WEB.sale=async()=>{await sb.auth.signOut();location.reload()};
 ns={db:lista,assets:lista.then(()=>assets),user:lista.then(()=>({id:async()=>WEB.yo.id,can:async()=>true,canEdit:async()=>true,isOwner:async()=>true,profiles:async ids=>Object.fromEntries(ids.map(i=>[i,{name:i===WEB.yo.id?(WEB.yo.email||'').split('@')[0]:i.startsWith('p:')?window.__t.nom(i.slice(2)):''}]))}))};
}else{
 /* empleados y tableta: el servidor manda solo lo que cada uno puede ver, y se vuelve a pedir cada poco */
 let D=[],oyen=new Set(),pide=null;const pinta=()=>oyen.forEach(f=>f());
 const trae=async()=>{if(!pide)return;const q=pide;try{const r=await q();if(q!==pide)return;D=r.docs;WEB.p=r.p||null;WEB.ok=1;WEB.ult=new Date();pinta()}catch(e){if(e.code==='sesion'&&q===pide){WEB.suelta0();}throw e}};
 const consulta=(c,W=[])=>{const S=()=>({docs:D.filter(x=>x.c===c&&W.every(([f,o,v])=>OP[o](x.d[f],v))).map(x=>snapD(x.id,x.d)),metadata:{fromCache:false}});return{where:(f,o,v)=>consulta(c,[...W,[f,o,v]]),limit:()=>consulta(c,W),get:async()=>S(),onSnapshot:fn=>{const f=()=>fn(S());oyen.add(f);queueMicrotask(f);return()=>oyen.delete(f)}}};
 let cola=0;const doc=ruta=>{const[c,id]=ruta.split('/'),lee=()=>snapD(id,D.find(x=>x.c===c&&x.id===id)?.d),up=async d=>{if(M!=='equipo')return;cola++;try{await api('guarda',{tk:ls.g('tk'),c,id,d})}finally{cola--;if(!cola)trae().catch(()=>{})}};return{get:async()=>lee(),set:up,update:up,delete:async()=>{throw err('servidor','No tienes permiso para eso.')},onSnapshot:fn=>{const f=()=>fn(lee());oyen.add(f);queueMicrotask(f);return()=>oyen.delete(f)}}};
 ns={db:Promise.resolve({collection:c=>consulta(c),doc}),assets:Promise.resolve({upload:async()=>{throw err('servidor')},delete:async()=>{}})};
 const vacia=()=>{D=[];WEB.p=null;WEB.ok=0;pide=null;pinta()};
 if(M==='equipo'){const ses=()=>api('datos',{tk:ls.g('tk')});WEB.suelta0=()=>{ls.s('tk',null);vacia()};if(ls.g('tk')){pide=ses;WEB.carga=1;trae().catch(e=>{if(e.code!=='sesion')WEB.falla=e.message}).finally(()=>{WEB.carga=0;pinta();window.__t?.draw()})}
  WEB.entra=async(email,pin)=>{const r=await api('entra',{email,pin});ls.s('tk',r.tk);pide=ses;await trae()};WEB.sale=()=>{api('sale',{tk:ls.g('tk')}).catch(()=>{});WEB.suelta0()};
  WEB.url=async aid=>(await api('fichero',{tk:ls.g('tk'),aid})).url}
 else{const cod=()=>ls.g('tid'),q=()=>api('tab',{code:cod()});WEB.suelta0=vacia;if(cod()){pide=q;WEB.carga=1;trae().catch(e=>{if(e.code!=='sesion')WEB.falla=e.message}).finally(()=>{WEB.carga=0;pinta();window.__t?.draw()})}
  WEB.conecta=async k=>{const r=await api('tab',{code:k});ls.s('tid',k);pide=q;D=r.docs;WEB.ok=1;WEB.falla='';WEB.ult=new Date();pinta()};
  WEB.pin=(p,pin)=>api('tabpin',{code:cod(),p,pin});
  WEB.ficha=async b=>{const r=await api('tabficha',{code:cod(),...b});await trae().catch(()=>{});return r}}
 WEB.trae=()=>{if(!cola)return trae().then(()=>{WEB.falla=''}).catch(e=>{WEB.falla=e.message})};setInterval(()=>{if(!document.hidden)WEB.trae()},M==='fichar'?30000:60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)WEB.trae()});
}
ns.downloads=Promise.resolve({save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}});
window.claude={use:n=>ns[n]||Promise.resolve(null)};
/* archivos privados: se abren con un enlace que caduca */
const B='/_blob/';new MutationObserver(()=>document.querySelectorAll(`img[src^="${B}"]`).forEach(i=>{const a=i.getAttribute('src').slice(B.length);i.removeAttribute('src');WEB.url?.(a).then(u=>i.src=u).catch(()=>{i.alt='No se ha podido abrir la foto'})})).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('click',e=>{const a=e.target.closest?.(`a[href^="${B}"]`);if(!a)return;e.preventDefault();const w=window.open('','_blank');WEB.url(a.getAttribute('href').slice(B.length)).then(u=>{if(w)w.location=u;else location.href=u}).catch(()=>{w?.close()})});
}
