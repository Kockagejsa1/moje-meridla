/* Můj odečet — Life OS private cloud copy. The publishable key is public
   by design; authentication and row-level security enforce ownership. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.MeterCloud=factory({fetch:root.fetch.bind(root),confirm:root.confirm.bind(root)});
})(typeof window==='undefined'?globalThis:window,function createMeterCloud(deps){
 'use strict';
 const base='https://xdrjqnhenbxlgxwdrvdc.supabase.co',key="sb_publishable_3KSQMtjyM2wjb99NQFASwQ_5qbCA6Fd";
 const allowed=['elektrina','plyn','studena','tepla'];
 let session=null,remote=null,checked=false,message='Přihlas se stejnými přihlašovacími údaji jako v aplikaci Můj trénink.',busy=false,activeHost=null,snapshotProvider=null;
 const error=(m,status)=>Object.assign(new Error(m),{status});
 function snapshot(raw){
  if(!raw||!Array.isArray(raw.readings)||!Array.isArray(raw.enabled))throw error('Neplatná struktura odečtů.');
  const enabled=[...new Set(raw.enabled.filter(t=>allowed.includes(t)))];
  if(!enabled.length)throw error('Není vybrané žádné měřidlo.');
  const readings=raw.readings.map((r,i)=>{
   if(!r||!allowed.includes(r.type)||typeof r.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||r.value===null||r.value===''||!Number.isFinite(Number(r.value))||Number(r.value)<0)throw error('Odečet '+(i+1)+' obsahuje neplatný údaj. Nejprve jej zkontroluj.');
   const v={type:r.type,date:r.date,value:Number(r.value)};
   if(typeof r.id==='string'||typeof r.id==='number')v.id=r.id;
   return v;
  });return {readings,enabled};
 }
 function rowKey(r){return (r.id!==undefined&&r.id!==null)?'id:'+String(r.id):'value:'+r.type+'|'+r.date+'|'+r.value;}
 function subsetMissing(local,cloud){
  const count=new Map();local.readings.forEach(r=>count.set(rowKey(r),(count.get(rowKey(r))||0)+1));
  let missing=0;for(const r of cloud.readings){const k=rowKey(r),n=count.get(k)||0;if(n===0)missing++;else count.set(k,n-1);}
  return missing;
 }
 async function request(path,method='GET',body,prefer,auth=true){
  const headers={apikey:key,Accept:'application/json'};
  if(body!==undefined)headers['Content-Type']='application/json';
  if(auth&&session)headers.Authorization='Bearer '+session.access_token;
  if(prefer)headers.Prefer=prefer;
  const response=await deps.fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit'});
  if(!response.ok){
   if(auth&&(response.status===401||response.status===403)){session=null;remote=null;checked=false;throw error('Přihlášení vypršelo nebo není povolen přístup. Přihlas se znovu.',response.status);}
   if(response.status===409)throw error('Cloudová kopie se mezitím změnila. Načti stav a zkus znovu.',409);
   throw error(auth?'Připojení k Life OS se nepodařilo ('+response.status+').':'Přihlášení se nepodařilo. Zkontroluj údaje.',response.status);
  }
  return response.status===204?null:response.json();
 }
 function ownPath(){if(!session?.user?.id)throw error('Nejprve se přihlas.');return '/rest/v1/meter_state?user_id=eq.'+encodeURIComponent(session.user.id);}
 async function read(){
  const rows=await request(ownPath()+'&select=payload,revision,updated_at');
  if(!Array.isArray(rows)||rows.length>1)throw error('Neočekávaná odpověď databáze.');
  remote=rows[0]||null;checked=true;if(remote)snapshot(remote.payload);
  return remote;
 }
 async function login(email,password){
  session=null;remote=null;checked=false;
  const s=await request('/auth/v1/token?grant_type=password','POST',{email:email.trim(),password},undefined,false);
  if(!s?.access_token||!s?.user?.id)throw error('Přihlášení nebylo potvrzeno.');
  session=s;return read();
 }
 async function logout(){
  try{if(session)await request('/auth/v1/logout?scope=local','POST');}
  finally{session=null;remote=null;checked=false;}
 }
 function when(value){
  const d=new Date(value);return Number.isNaN(d.getTime())?'neznámý čas':new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Prague'}).format(d);
 }
 async function upload(raw,approve=deps.confirm){
  if(!session)throw error('Nejprve se přihlas.');
  const payload=snapshot(raw);
  if(!payload.readings.length)throw error('V telefonu nejsou žádné odečty. Prázdná kopie se neodesílá.');
  const existing=await read();
  if(existing){
   const cloud=snapshot(existing.payload),missing=subsetMissing(payload,cloud);
   if(missing)throw error('V cloudu je '+missing+' záznamů, které lokálně chybí. Odeslání jsem zastavil, aby se neztratily. Stáhni si cloudovou zálohu a nejdřív porovnej data.');
  }
  if(!approve(existing?'Aktualizovat soukromou kopii v Life OS? Cloud nyní obsahuje '+existing.payload.readings.length+' odečtů, telefon '+payload.readings.length+'. Místní data se nezmění.':'Odeslat '+payload.readings.length+' odečtů do soukromého Life OS? Místní data se nezmění.'))return false;
  const rows=existing
   ?await request(ownPath()+'&revision=eq.'+encodeURIComponent(existing.revision),'PATCH',{payload},'return=representation')
   :await request('/rest/v1/meter_state','POST',{user_id:session.user.id,payload},'return=representation');
  if(!Array.isArray(rows)||rows.length!==1)throw error('Cloudová kopie se mezitím změnila. Data nebyla přepsána.');
  remote=rows[0];checked=true;const expectedRevision=remote.revision;
  const verified=await read();
  if(!verified||Number(verified.revision)!==Number(expectedRevision)||JSON.stringify(snapshot(verified.payload))!==JSON.stringify(payload))throw error('Výsledek uložení nelze potvrdit. Načti stav cloudu.');
  return verified;
 }
 async function download(){
  const row=await read();if(!row)throw error('Cloudová kopie zatím neexistuje.');
  return snapshot(row.payload);
 }
 function saveFile(payload){
  const file=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(file),a=document.createElement('a');
  a.href=url;a.download='muj-odecet-life-os-zaloha.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),500);
 }
 function render(){
  const host=activeHost;if(!host||!host.isConnected)return;
  host.innerHTML='<div class="cloud-heading"><span class="cloud-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18H5a4 4 0 0 1-.2-8A7 7 0 0 1 18 8a5 5 0 0 1 0 10h-2M12 12v9m-3-3 3 3 3-3"/></svg></span><div><h2>Life OS</h2><p class="muted">Soukromá záloha a propojení s Dotem</p></div><span class="cloud-badge '+(session?'online':'')+'">'+(session?'Přihlášeno':'Odpojeno')+'</span></div>'+
  '<p class="muted">Odečty zůstanou v telefonu. Cloudovou kopii aktualizuješ ručně tlačítkem Odeslat do cloudu.</p>'+
  (!session?'<form id="cloudLogin" class="cloud-form"><label for="cloudEmail">E-mail účtu Life OS</label><input id="cloudEmail" type="email" autocomplete="username" required><label for="cloudPassword">Heslo</label><input id="cloudPassword" type="password" autocomplete="current-password" required><button class="btn full" type="submit" '+(busy?'disabled':'')+'>Přihlásit se</button></form>':
   '<div class="cloud-state"><span class="mini-label">POSLEDNÍ CLOUDOVÁ KOPIE</span><strong id="cloudCount">—</strong><span class="muted" id="cloudDate"></span></div><button class="btn full" id="cloudUpload" type="button" '+(busy?'disabled':'')+'>Odeslat do cloudu</button><button class="btn secondary full" id="cloudDownload" type="button" '+(busy?'disabled':'')+'>Stáhnout cloudovou zálohu (JSON)</button><div class="cloud-actions"><button class="text-btn" id="cloudRefresh" type="button" '+(busy?'disabled':'')+'>Obnovit stav</button><button class="text-btn" id="cloudLogout" type="button" '+(busy?'disabled':'')+'>Odhlásit se</button></div><p class="muted">Stažení vytvoří soubor, nepřepíše data telefonu. Pro obnovu jej importuj v části Záloha a obnova.</p>')+
  '<p class="cloud-message" id="cloudMessage" role="status"></p>';
  host.querySelector('#cloudMessage').textContent=busy?'Pracuji…':message;
  if(session){
   host.querySelector('#cloudCount').textContent=remote?remote.payload.readings.length+' odečtů':checked?'Zatím žádná kopie':'Neověřeno';
   host.querySelector('#cloudDate').textContent=remote?when(remote.updated_at):'';
   host.querySelector('#cloudUpload').onclick=()=>run(async()=>{const r=await upload(snapshotProvider());return r?'Cloudová kopie uložena a ověřena ('+r.payload.readings.length+' odečtů).':'Odeslání zrušeno.';});
   host.querySelector('#cloudDownload').onclick=()=>run(async()=>{saveFile(await download());return 'Soubor zálohy stažen, místní data nezměněna.';});
   host.querySelector('#cloudRefresh').onclick=()=>run(async()=>{await read();return 'Stav cloudu ověřen.';});
   host.querySelector('#cloudLogout').onclick=()=>run(async()=>{await logout();return 'Odhlášeno.';});
  }else{
   host.querySelector('#cloudLogin').onsubmit=e=>{e.preventDefault();const email=host.querySelector('#cloudEmail').value,password=host.querySelector('#cloudPassword').value;host.querySelector('#cloudPassword').value='';run(async()=>{await login(email,password);return 'Přihlášení ověřeno. Nyní můžeš odeslat odečty.';});};
  }
 }
 async function run(task){if(busy)return;busy=true;render();try{message=await task();}catch(e){message=e?.message||'Připojení se nepodařilo.';}finally{busy=false;render();}}
 function mount(host,provider){activeHost=host;snapshotProvider=provider;render();}
 return {mount,snapshot,subsetMissing,login,logout,upload,download,read};
});
