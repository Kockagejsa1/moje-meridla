/* Můj odečet — Life OS private cloud copy. The publishable key is public
   by design; authentication and row-level security enforce ownership. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else {
  let store=null;try{store=root.localStorage}catch{}
  root.MeterCloud=factory({fetch:root.fetch.bind(root),confirm:root.confirm.bind(root),storage:store,crypto:root.crypto,online:()=>root.navigator.onLine!==false});
  root.addEventListener('online',()=>root.MeterCloud.changed());
  root.document.addEventListener('visibilitychange',()=>{if(root.document.visibilityState==='visible')root.MeterCloud.changed()});
 }
})(typeof window==='undefined'?globalThis:window,function createMeterCloud(deps){
 'use strict';
 const base='https://xdrjqnhenbxlgxwdrvdc.supabase.co',key="sb_publishable_3KSQMtjyM2wjb99NQFASwQ_5qbCA6Fd";
 const allowed=['elektrina','plyn','studena','tepla'];
 let session=null,remote=null,checked=false,message='Přihlas se stejnými přihlašovacími údaji jako v aplikaci Můj trénink.',busy=false,activeHost=null,snapshotProvider=null;
 const error=(m,status)=>Object.assign(new Error(m),{status});
 const AUTO_KEY='mojeMeridlaLifeOSAutoV1';
 let auto=null,queued=false,timer=null,retries=0,started=false;
 const online=()=>!deps.online||deps.online();
 const clock=()=>Math.floor(Date.now()/1000);
 function slimSession(s,previous=null){
  if(!s?.access_token||!(s?.user?.id||previous?.user?.id))throw error('Přihlášení nebylo potvrzeno.');
  const id=s.user?.id||previous.user.id;
  if(previous&&id!==previous.user.id)throw error('Přihlášení změnilo účet. Automatická záloha zastavena.');
  return {access_token:s.access_token,refresh_token:s.refresh_token||previous?.refresh_token||null,expires_at:Number(s.expires_at)|| (Number(s.expires_in)>0?clock()+Number(s.expires_in):null),user:{id}};
 }
 function stored(){try{return JSON.parse(deps.storage?.getItem(AUTO_KEY)||'null')}catch{return null}}
 function sameBase(a,b){return !!a&&!!b&&a.userId===b.userId&&String(a.revision)===String(b.revision)&&a.digest===b.digest;}
 function saveAuto(){
  if(!auto||!session?.refresh_token||auto.userId!==session.user.id||!deps.storage)throw error('Přihlášení nelze bezpečně uchovat na tomto zařízení.');
  deps.storage.setItem(AUTO_KEY,JSON.stringify({baseline:auto,session}));
 }
 function stopAuto(onlyOwn=false){
  if(!onlyOwn||sameBase(stored()?.baseline,auto)){try{deps.storage?.removeItem(AUTO_KEY)}catch{}}
  auto=null;queued=false;clearTimeout(timer);timer=null;retries=0;updateHome();
 }
 async function digest(payload){
  if(!deps.crypto?.subtle)throw error('Automatická záloha vyžaduje bezpečné připojení (HTTPS).');
  const bytes=new TextEncoder().encode(JSON.stringify(snapshot(payload)));
  return Array.from(new Uint8Array(await deps.crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');
 }
 async function baseline(row,payload){
  auto={userId:session.user.id,revision:row.revision,digest:await digest(payload),updatedAt:row.updated_at,count:payload.readings.length};saveAuto();
 }
 function checkDevice(){
  if(!sameBase(stored()?.baseline,auto)){stopAuto(true);throw error('Zálohu mezitím změnila jiná karta. Ověř místní a cloudová data v Nastavení.',409)}
 }
 async function ensureFresh(){
  if(!session||!session.expires_at||session.expires_at>clock()+60)return;
  if(!session.refresh_token){stopAuto();session=null;throw error('Platnost přihlášení vypršela. Přihlas se znovu.',401);}
  if(auto)checkDevice();
  const previous=session;
  try{
   const fresh=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:previous.refresh_token},undefined,false);
   session=slimSession(fresh,previous);if(auto)saveAuto();
  }catch(e){if(e.status===400||e.status===401||e.status===403){stopAuto();session=null;remote=null;checked=false;throw error('Přihlášení vypršelo. Přihlas se znovu a zapni automatickou zálohu.',401);}throw e;}
 }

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
  if(auth&&session)await ensureFresh();
  const headers={apikey:key,Accept:'application/json'};
  if(body!==undefined)headers['Content-Type']='application/json';
  if(auth&&session)headers.Authorization='Bearer '+session.access_token;
  if(prefer)headers.Prefer=prefer;
  const response=await deps.fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit'});
  if(!response.ok){
   if(auth&&(response.status===401||response.status===403)){stopAuto();session=null;remote=null;checked=false;throw error('Přihlášení vypršelo nebo není povolen přístup. Přihlas se znovu.',response.status);}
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
  session=slimSession(s);return read();
 }
 async function logout(){
  try{if(session)await request('/auth/v1/logout?scope=local','POST');}
  finally{stopAuto();session=null;remote=null;checked=false;}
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
  if(auto)await baseline(verified,payload);
  return verified;
 }
 async function download(){
  const row=await read();if(!row)throw error('Cloudová kopie zatím neexistuje.');
  return snapshot(row.payload);
 }

 async function enable(raw,approve=deps.confirm){
  if(!session)throw error('Nejprve se přihlas.');
  if(!session.refresh_token)throw error('Pro trvalé přihlášení se odhlas a znovu přihlas.');
  const local=snapshot(raw);
  if(!local.readings.length)throw error('V telefonu nejsou odečty. Nejprve je ulož.');
  const row=await read();
  if(!row||await digest(row.payload)!==await digest(local))throw error('Nejprve stiskni Odeslat do cloudu a ověř, že kopie odpovídají. Potom zapni automatickou zálohu.');
  if(!approve('Zapnout automatické odesílání po uložení odečtů na tomto zařízení? Přihlášení se zde zapamatuje. Zapínej pouze na vlastním telefonu. Heslo se neukládá.'))return false;
  try{await baseline(row,local);}catch(e){stopAuto();throw e;}
  message='Automatická záloha je zapnutá. Poslední kopie odpovídá telefonu.';updateHome();return true;
 }
 function start(provider){
  snapshotProvider=provider;if(started)return;started=true;
  const cfg=stored();
  if(cfg?.baseline?.userId&&cfg?.baseline?.digest&&cfg?.baseline?.revision>0&&cfg?.session?.refresh_token&&cfg.session.user?.id===cfg.baseline.userId){
   auto=cfg.baseline;session=cfg.session;message='Automatická záloha je zapnutá.';changed();
  }else if(cfg){try{deps.storage?.removeItem(AUTO_KEY)}catch{}}
  updateHome();
 }
 function changed(delay=250){
  if(!auto)return;queued=true;clearTimeout(timer);timer=setTimeout(()=>{timer=null;void flush();},delay);updateHome();
 }
 function imported(){
  if(auto){stopAuto();message='Import změnil místní kopii. Automatická záloha je pozastavená; zkontroluj, zda cloud i telefon obsahují správná data.';render();}
 }
 async function flush(){
  clearTimeout(timer);timer=null;
  if(!auto||!session||!snapshotProvider)return false;
  if(busy){changed(600);return false;}
  if(!online()){queued=true;message='Bez internetu: změny zůstávají v telefonu a odešlou se po připojení.';render();return false;}
  busy=true;queued=false;updateHome();
  try{
   checkDevice();
   const local=snapshot(snapshotProvider()),localHash=await digest(local);
   if(localHash===auto.digest){message='Místní data od poslední ověřené zálohy nezměněna.';retries=0;return true;}
   if(!local.readings.length)throw error('Prázdné odečty neodesílám.',409);
   const row=await read();
   if(!row||String(row.revision)!==String(auto.revision)||await digest(row.payload)!==auto.digest)throw error('Cloudová kopie se změnila na jiném zařízení. Automatické zálohování pozastaveno; porovnej kopie.',409);
   if(subsetMissing(local,snapshot(row.payload)))throw error('Místní kopii chybí dříve uložené odečty. Automatická záloha byla zastavena.',409);
   checkDevice();
   const rows=await request(ownPath()+'&revision=eq.'+encodeURIComponent(row.revision),'PATCH',{payload:local},'return=representation');
   if(!Array.isArray(rows)||rows.length!==1)throw error('Cloud se mezitím změnil. Automatická záloha zastavena.',409);
   const expected=rows[0].revision,verified=await read();
   if(!verified||String(verified.revision)!==String(expected)||await digest(verified.payload)!==localHash)throw error('Výsledek zálohy nelze potvrdit. Zkontroluj cloudovou kopii.',409);
   await baseline(verified,local);message='Automaticky uloženo a ověřeno ('+local.readings.length+' odečtů).';retries=0;
   if(await digest(snapshotProvider())!==localHash)queued=true;
   return true;
  }catch(e){
   if(e?.status===409||e?.status===401||e?.status===403||!auto){if(auto)stopAuto(true);message=e?.message||'Automatická záloha pozastavena.';}
   else if(e?.status===400){stopAuto(true);message=e.message;}
   else{queued=true;message='Automatická záloha zatím nedokončena. Místní data jsou uložená. '+(e?.message||'Zkusím to při připojení.');if(retries<1){retries++;changed(8000);} }
   return false;
  }finally{busy=false;render();if(queued&&auto&&online()&&timer===null&&retries===0)changed();}
 }
 function updateHome(){
  if(typeof document==='undefined')return;
  const b=document.getElementById('homeCloudStatus');if(!b)return;
  b.textContent=!auto?'Life OS · ruční záloha':busy||queued?'Life OS · čeká na zálohu':'Life OS · automatická záloha';
 }
 function disable(){stopAuto();message='Automatická záloha vypnutá. Přihlášení se na zařízení nebude uchovávat.';render();}

 function saveFile(payload){
  const file=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(file),a=document.createElement('a');
  a.href=url;a.download='muj-odecet-life-os-zaloha.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),500);
 }
 function render(){
  updateHome();const host=activeHost;if(!host||!host.isConnected)return;
  host.innerHTML='<div class="cloud-heading"><span class="cloud-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18H5a4 4 0 0 1-.2-8A7 7 0 0 1 18 8a5 5 0 0 1 0 10h-2M12 12v9m-3-3 3 3 3-3"/></svg></span><div><h2>Life OS</h2><p class="muted">Soukromá záloha a propojení s Dotem</p></div><span class="cloud-badge '+(session?'online':'')+'">'+(session?'Přihlášeno':'Odpojeno')+'</span></div>'+
  '<p class="muted">Odečty zůstávají v telefonu. Zapni automatickou zálohu na vlastním zařízení, nebo je odešli ručně.</p>'+
  (!session?'<form id="cloudLogin" class="cloud-form"><label for="cloudEmail">E-mail účtu Life OS</label><input id="cloudEmail" type="email" autocomplete="username" required><label for="cloudPassword">Heslo</label><input id="cloudPassword" type="password" autocomplete="current-password" required><button class="btn full" type="submit" '+(busy?'disabled':'')+'>Přihlásit se</button></form>':
   '<div class="cloud-state"><span class="mini-label">POSLEDNÍ CLOUDOVÁ KOPIE</span><strong id="cloudCount">—</strong><span class="muted" id="cloudDate"></span></div><div class="auto-sync-card"><b>Automatická záloha</b><span class="cloud-badge '+(auto?'online':'')+'">'+(auto?'Zapnuto':'Vypnuto')+'</span><p class="muted">Po každém uložení odečtů se cloud aktualizuje, jakmile je připojení. Při zapnutí se přihlášení uchová v tomto zařízení.</p><button class="btn '+(auto?'secondary':'')+' full" id="cloudAuto" type="button" '+(busy?'disabled':'')+'>'+(auto?'Vypnout automatickou zálohu':'Zapnout automatickou zálohu')+'</button></div><button class="btn full" id="cloudUpload" type="button" '+(busy?'disabled':'')+'>Odeslat do cloudu</button><button class="btn secondary full" id="cloudDownload" type="button" '+(busy?'disabled':'')+'>Stáhnout cloudovou zálohu (JSON)</button><div class="cloud-actions"><button class="text-btn" id="cloudRefresh" type="button" '+(busy?'disabled':'')+'>Obnovit stav</button><button class="text-btn" id="cloudLogout" type="button" '+(busy?'disabled':'')+'>Odhlásit se</button></div><p class="muted">Stažení vytvoří soubor, nepřepíše data telefonu. Pro obnovu jej importuj v části Záloha a obnova.</p>')+
  '<p class="cloud-message" id="cloudMessage" role="status"></p>';
  host.querySelector('#cloudMessage').textContent=busy?'Pracuji…':message;
  if(session){
   host.querySelector('#cloudCount').textContent=remote?remote.payload.readings.length+' odečtů':auto?auto.count+' odečtů (poslední ověřená kopie)':checked?'Zatím žádná kopie':'Neověřeno';
   host.querySelector('#cloudDate').textContent=remote?when(remote.updated_at):auto?when(auto.updatedAt):'';
   host.querySelector('#cloudAuto').onclick=()=>auto?disable():run(async()=>await enable(snapshotProvider())?'Zapnuto. Další uložení se odešlou automaticky.':'Zapnutí zrušeno.');
   host.querySelector('#cloudUpload').onclick=()=>run(async()=>{const r=await upload(snapshotProvider());return r?'Cloudová kopie uložena a ověřena ('+r.payload.readings.length+' odečtů).':'Odeslání zrušeno.';});
   host.querySelector('#cloudDownload').onclick=()=>run(async()=>{saveFile(await download());return 'Soubor zálohy stažen, místní data nezměněna.';});
   host.querySelector('#cloudRefresh').onclick=()=>run(async()=>{await read();return 'Stav cloudu ověřen.';});
   host.querySelector('#cloudLogout').onclick=()=>run(async()=>{await logout();return 'Odhlášeno.';});
  }else{
   host.querySelector('#cloudLogin').onsubmit=e=>{e.preventDefault();const email=host.querySelector('#cloudEmail').value,password=host.querySelector('#cloudPassword').value;host.querySelector('#cloudPassword').value='';run(async()=>{await login(email,password);return 'Přihlášení ověřeno. Nyní můžeš odeslat odečty.';});};
  }
 }
 async function run(task){if(busy)return;busy=true;render();try{message=await task();}catch(e){message=e?.message||'Připojení se nepodařilo.';}finally{busy=false;render();if(queued&&auto)changed();}}
 function mount(host,provider){activeHost=host;snapshotProvider=provider;render();}
 return {mount,start,changed,imported,enable,disable,flush,updateHome,snapshot,subsetMissing,login,logout,upload,download,read,getAuto:()=>!!auto};
});
