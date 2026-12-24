const TYPES={elektrina:["⚡","Elektřina","kWh"],plyn:["🟠","Plyn","m³"],studena:["🔵","Studená voda","m³"],tepla:["🔴","Teplá voda","m³"]};
let data={readings:[],enabled:["elektrina","plyn","studena","tepla"]};

function load(){try{const x=JSON.parse(localStorage.getItem("mojeMeridla"));if(x&&Array.isArray(x.readings)){data={...data,...x,readings:x.readings};const enabled=Array.isArray(x.enabled)?x.enabled.filter(t=>Object.hasOwn(TYPES,t)):[];data.enabled=enabled.length?[...new Set(enabled)]:Object.keys(TYPES);}}catch(e){}}
function savedMeterSnapshot(){try{const x=JSON.parse(localStorage.getItem("mojeMeridla"));return x&&Array.isArray(x.readings)?{readings:x.readings,enabled:x.enabled}:{readings:[],enabled:data.enabled};}catch{return {readings:[],enabled:data.enabled};}}
function save(){try{localStorage.setItem("mojeMeridla",JSON.stringify(data));}catch(e){return false;}window.MeterCloud?.changed();return true;}
function latest(t){const r=data.readings.filter(x=>x.type===t).sort((a,b)=>String(a.date).localeCompare(String(b.date)));return r.length?r[r.length-1]:null;}
function previousReading(t,r){return data.readings.filter(x=>x.type===t&&String(x.date)<String(r.date)).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0]||null;}

const ICONS={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 history:'<path d="M4 5h16M4 12h16M4 19h16"/><circle cx="6" cy="5" r="1"/><circle cx="6" cy="12" r="1"/><circle cx="6" cy="19" r="1"/>',
 add:'<path d="M12 5v14M5 12h14"/>',
 stats:'<path d="M3 3v18h18M7 15l4-4 4 2 5-6"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/><circle cx="12" cy="12" r="8"/>',
 moon:'<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
 elektrina:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
 plyn:'<path d="M12 2c1 6 6 8 6 13a6 6 0 0 1-12 0c0-3 2-5 3-7 0 4 2 4 3 2 1-2 1-5 0-8z"/>',
 studena:'<path d="M12 2c3 5 7 9 7 14a7 7 0 0 1-14 0c0-5 4-9 7-14z"/><path d="M8 16c0 2 1 3 3 4"/>',
 tepla:'<path d="M12 2c3 5 7 9 7 14a7 7 0 0 1-14 0c0-5 4-9 7-14z"/><path d="M9 17c0-2 2-2 2-4s-1-2-1-3M14 17c0-2 2-2 2-4"/>',
 camera:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="m8 6 2-3h4l2 3"/><circle cx="12" cy="13" r="3.5"/>',
 gallery:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 16 5-5 5 5 3-3 5 5"/>',
 edit:'<path d="m14 5 5 5M4 20l5-1 12-12-5-5L4 14z"/>',
 arrow:'<path d="M8 5l7 7-7 7"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 upload:'<path d="M12 17V5m-5 5 5-5 5 5M4 17v4h16v-4"/>',
 back:'<path d="m15 5-7 7 7 7"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[name]||'')+'</svg>';}
function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function dateLabel(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?Number(m[3])+'. '+Number(m[2])+'. '+m[1]:String(d||'—');}
function monthLabel(d,short=false){const m=String(d).match(/^(\d{4})-(\d{2})$/);if(!m)return String(d);return new Intl.DateTimeFormat('cs-CZ',{month:short?'short':'long',year:'numeric'}).format(new Date(Number(m[1]),Number(m[2])-1,1));}
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function num(v,max=3){return Number(v).toLocaleString('cs-CZ',{maximumFractionDigits:max});}
function meterIcon(t){return '<span class="meter-icon '+t+'">'+icon(t)+'</span>';}
function heading(title,sub){return '<div class="page-heading"><h1>'+title+'</h1><p>'+sub+'</p></div>';}
function page(name){document.querySelectorAll('nav [data-page]').forEach(b=>{if(b.dataset.page===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});document.body.dataset.page=name;}
let toastTimer;
function notify(msg){const t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},3000);}
function go(name){({home,add,history,stats,settings}[name]||home)();window.scrollTo?.({top:0,behavior:'instant'});}
function sortedReadings(type){return data.readings.filter(r=>r.type===type&&r.date&&Number.isFinite(Number(r.value))).slice().sort((x,y)=>String(x.date).localeCompare(String(y.date)));}
function monthlyData(readings){const monthly={},consumption=new Map();for(let i=1;i<readings.length;i++){const prev=readings[i-1],r=readings[i],diff=Number(r.value)-Number(prev.value);if(diff>=0){consumption.set(String(r.id),diff);const m=String(r.date).slice(0,7);monthly[m]=(monthly[m]||0)+diff;}}return {monthly,consumption};}
function selectMeter(id,types,selected){return '<label class="sr-only" for="'+id+'">Vyber měřidlo</label><select class="meter-select" id="'+id+'">'+types.map(t=>'<option value="'+t+'" '+(t===selected?'selected':'')+'>'+esc(TYPES[t][1])+'</option>').join('')+'</select>';}
function empty(title,body){return '<div class="card empty"><div class="empty-icon">'+icon('history')+'</div><strong>'+title+'</strong><p class="muted">'+body+'</p></div>';}
function readingValue(v,unit){return '<span class="reading-number">'+num(v)+'</span> <small>'+esc(unit)+'</small>';}
function validEntry(value,date,type){return TYPES[type]&&typeof value==='string'&&value.trim()!==''&&Number.isFinite(Number(value.trim().replace(',','.')))&&Number(value.trim().replace(',','.'))>=0&&/^\d{4}-\d{2}-\d{2}$/.test(date);}
function newId(){return data.readings.reduce((max,r)=>Number.isFinite(Number(r.id))?Math.max(max,Number(r.id)+1):max,Date.now());}


function home(){
 page('home');const a=document.getElementById('app');
 const total=data.readings.length,active=data.enabled.length,last=data.readings.slice().sort((x,y)=>String(y.date).localeCompare(String(x.date)))[0];
 let html='<section class="hero"><div class="hero-top"><span class="eyebrow">'+icon('home')+' DOMÁCNOST</span><span class="hero-date">'+esc(dateLabel(today()))+'</span></div><h1>Přehled spotřeby</h1><p>Všechna měřidla na jednom místě.</p><div class="hero-metrics"><div><strong>'+active+'</strong><span>Aktivní měřidla</span></div><div><strong>'+total+'</strong><span>Uložené odečty</span></div><div><strong class="date-metric">'+esc(last?dateLabel(last.date):'—')+'</strong><span>Poslední odečet</span></div></div><button class="hero-action" id="newReading">'+icon('add')+' Přidat odečet</button><button type="button" class="hero-cloud-status" id="homeCloudStatus">Life OS · ruční záloha</button></section>';
 html+='<div class="section-title"><h2>Moje měřidla</h2><button class="text-btn" id="manageMeters">Spravovat '+icon('arrow')+'</button></div><div class="meter-grid">';
 data.enabled.filter(t=>TYPES[t]).forEach(t=>{
  const m=TYPES[t],r=latest(t),p=r?previousReading(t,r):null,d=r&&p?Number(r.value)-Number(p.value):null;
  html+='<article class="card meter-card"><div class="meter-head">'+meterIcon(t)+'<span class="type-title">'+esc(m[1])+'</span></div><div class="mini-label">POSLEDNÍ STAV</div><div class="meter-reading">'+(r?readingValue(r.value,m[2]):'<span class="reading-number">—</span> <small>'+esc(m[2])+'</small>')+'</div><div class="muted meter-date">'+(r?esc(dateLabel(r.date)):'Zatím bez odečtu')+'</div><div class="meter-consumption"><span>Od minulého odečtu</span><strong>'+(d===null?'—':d<0?'Nelze určit':'+'+num(d)+' '+m[2])+'</strong></div><div class="meter-actions"><button type="button" class="text-btn" data-meter-history="'+t+'">Historie '+icon('arrow')+'</button><button type="button" class="round-add" aria-label="Přidat odečet: '+esc(m[1])+'" data-meter-add="'+t+'">'+icon('add')+'</button></div></article>';
 });
 html+='</div>';
 if(last){const recent=data.readings.filter(r=>TYPES[r.type]).slice().sort((x,y)=>String(y.date).localeCompare(String(x.date))).slice(0,4);html+='<div class="section-title"><h2>Poslední odečty</h2><button class="text-btn" id="allHistory">Všechny '+icon('arrow')+'</button></div><div class="card compact-list">'+recent.map(r=>'<button class="recent-row" data-recent-type="'+r.type+'">'+meterIcon(r.type)+'<span><b>'+esc(TYPES[r.type][1])+'</b><small>'+esc(dateLabel(r.date))+'</small></span><strong>'+num(r.value)+' <small>'+TYPES[r.type][2]+'</small></strong>'+icon('arrow')+'</button>').join('')+'</div>'}
 a.innerHTML=html;document.getElementById('newReading').onclick=()=>go('add');document.getElementById('manageMeters').onclick=()=>go('settings');
 a.querySelectorAll('[data-meter-add]').forEach(b=>b.onclick=()=>{add(b.dataset.meterAdd);window.scrollTo?.(0,0)});
 a.querySelectorAll('[data-meter-history],[data-recent-type]').forEach(b=>b.onclick=()=>{window._historyType=b.dataset.meterHistory||b.dataset.recentType;go('history')});
 const all=document.getElementById('allHistory');if(all)all.onclick=()=>go('history');const cloudStatus=document.getElementById('homeCloudStatus');if(cloudStatus)cloudStatus.onclick=()=>go('settings');window.MeterCloud?.updateHome();
}
function exifDate(file){
 return new Promise(resolve=>{
  if(!file||!file.type.match(/^image\/jpe?g$/i)){resolve(null);return;}
  const reader=new FileReader();
  reader.onload=function(){
   try{
    const v=new DataView(reader.result);if(v.getUint16(0,false)!==0xFFD8){resolve(null);return;}
    let o=2;
    while(o<v.byteLength){
     if(v.getUint8(o)!==0xFF){o++;continue;}
     const marker=v.getUint8(o+1),len=v.getUint16(o+2,false);
     if(marker===0xE1){
      const start=o+4;if(new TextDecoder().decode(new Uint8Array(v.buffer,start,6))!=="Exif\0\0"){o+=2+len;continue;}
      const t=start+6;const little=v.getUint16(t,false)===0x4949;const u16=p=>v.getUint16(p,little),u32=p=>v.getUint32(p,little);
      const ifd=t+u32(t+4);const n=u16(ifd);
      for(let i=0;i<n;i++){const p=ifd+2+i*12,tag=u16(p);if(tag===0x8769||tag===0x9003){const sub=t+u32(p+8),sn=u16(sub);for(let j=0;j<sn;j++){const q=sub+2+j*12;if(u16(q)===0x9003){const off=t+u32(q+8);const s=new TextDecoder().decode(new Uint8Array(v.buffer,off,19)).trim();const m=s.match(/(\\d{4}):(\\d{2}):(\\d{2})/);if(m){resolve(m[1]+"-"+m[2]+"-"+m[3]);return;}}}}}}
     o+=2+len;
    }
   }catch(e){}
   resolve(null);
  };reader.readAsArrayBuffer(file.slice(0,128*1024));
 });
}
function guessType(text,name){
 const s=(text+" "+name).toLowerCase();
 if(/kwh|kw\/h|elektr|elektrom/.test(s))return "elektrina";
 if(/tepl|hot water|tuv/.test(s))return "tepla";
 if(/vod|water|studen/.test(s))return "studena";
 if(/plyn|gas/.test(s))return "plyn";
 if(/m3|m³/.test(s)&&data.enabled.includes("plyn"))return "plyn";
 return data.enabled[0]||"elektrina";
}
function numberFromOCR(text){
 const a=(text||"").replace(/,/g,".").match(/\d[\d\s.]{2,}/g)||[];
 const nums=a.map(x=>x.replace(/\s/g,"")).filter(x=>/^\d+(?:\.\d+)?$/.test(x));
 return nums.length?nums.sort((a,b)=>b.length-a.length)[0]:"";
}
async function processPhotos(files){
 const results=[];const info=document.getElementById("photoInfo");
 for(let i=0;i<files.length;i++){
  const f=files[i];info.textContent="🔎 Zpracovávám fotografii "+(i+1)+" z "+files.length+"…";
  const date=await exifDate(f);let text="";
  try{if(window.Tesseract){const r=await Tesseract.recognize(f,"eng",{logger:m=>{if(m.status==="recognizing text"&&m.progress)info.textContent="🔎 OCR "+(i+1)+"/"+files.length+" — "+Math.round(m.progress*100)+" %";}});text=r.data.text||"";}}catch(e){}
  const value=numberFromOCR(text);const type=guessType(text,f.name);
  results.push({file:f,date:date||today(),value,type,ocr:text});
 }
 return results;
}

let photoSession=0;
function add(preselected){
 page('add');const session=++photoSession,a=document.getElementById('app');let photoResults=[];
 const initial=data.enabled.includes(preselected)?preselected:data.enabled[0];
 a.innerHTML=heading('Nový odečet','Zadej stav ručně nebo ho načti z fotografie.')+
 '<section class="card photo-card"><div class="section-kicker">'+icon('camera')+' FOTO ODEČET</div><h2>Vyfotit měřidlo</h2><p class="muted">Rozpoznání čísla z fotografie. Před uložením hodnoty zkontroluj.</p><div class="photo-buttons"><button type="button" class="btn" id="cameraBtn">'+icon('camera')+' Fotoaparát</button><button type="button" class="btn secondary" id="galleryBtn">'+icon('gallery')+' Galerie</button></div><input id="cameraInput" type="file" accept="image/*" capture="environment" hidden><input id="galleryInput" type="file" accept="image/*" multiple hidden><p id="photoInfo" class="muted" role="status">Z galerie lze vybrat více fotografií.</p><div id="photoResults"></div></section>'+
 '<form class="card entry-card" id="readingForm"><div class="section-kicker">'+icon('edit')+' RUČNÍ ZADÁNÍ</div><label for="type">Měřidlo</label><select id="type">'+data.enabled.filter(t=>TYPES[t]).map(t=>'<option value="'+t+'" '+(t===initial?'selected':'')+'>'+esc(TYPES[t][1])+'</option>').join('')+'</select><label for="date">Datum odečtu</label><input id="date" type="date" required value="'+today()+'"><label for="value">Stav měřidla <span class="muted" id="readingUnit"></span></label><div class="number-field"><input id="value" inputmode="decimal" autocomplete="off" placeholder="např. 12345,6"><span id="unitSuffix"></span></div><p id="previousState" class="muted"></p><button class="btn full" type="submit" id="saveReading">'+icon('check')+' Uložit odečet</button></form>';
 const type=document.getElementById('type'),date=document.getElementById('date'),value=document.getElementById('value'),form=document.getElementById('readingForm'),cam=document.getElementById('cameraInput'),gal=document.getElementById('galleryInput'),info=document.getElementById('photoInfo'),box=document.getElementById('photoResults');
 function refreshType(){const t=type.value,r=latest(t);document.getElementById('unitSuffix').textContent=TYPES[t][2];document.getElementById('previousState').textContent=r?'Poslední uložený stav: '+num(r.value)+' '+TYPES[t][2]+' ('+dateLabel(r.date)+')':'Pro měřidlo zatím nemáš uložený odečet.';}refreshType();type.onchange=refreshType;
 document.getElementById('cameraBtn').onclick=()=>cam.click();document.getElementById('galleryBtn').onclick=()=>gal.click();
 let pending=0;
 async function selected(files){if(!files?.length)return;const request=++pending;photoResults=[];box.innerHTML='';form.hidden=true;try{const results=await processPhotos(Array.from(files));if(session!==photoSession||request!==pending||!box.isConnected)return;photoResults=results;
 box.innerHTML=results.map((r,i)=>'<div class="photo-result"><div class="section-title"><b>Fotografie '+(i+1)+'</b><span class="muted">'+esc(r.file.name)+'</span></div><label for="pt'+i+'">Měřidlo</label><select id="pt'+i+'">'+data.enabled.map(t=>'<option value="'+t+'" '+(t===r.type?'selected':'')+'>'+esc(TYPES[t][1])+'</option>').join('')+'</select><label for="pd'+i+'">Datum odečtu</label><input type="date" id="pd'+i+'" value="'+esc(r.date)+'"><label for="pv'+i+'">Rozpoznaný stav</label><input id="pv'+i+'" value="'+esc(r.value)+'" inputmode="decimal" placeholder="Doplň stav ručně"></div>').join('')+'<div class="row"><button id="savePhotos" class="btn" type="button">'+icon('check')+' Uložit odečty ('+results.length+')</button><button class="btn secondary" id="cancelPhotos" type="button">Zrušit</button></div>';
 info.textContent='Zpracováno '+results.length+' fotografií. Ověř měřidla, data a hodnoty.';
 document.getElementById('cancelPhotos').onclick=()=>{photoResults=[];box.innerHTML='';form.hidden=false;cam.value='';gal.value='';info.textContent='Z galerie lze vybrat více fotografií.';};
 document.getElementById('savePhotos').onclick=()=>{const entries=photoResults.map((_,i)=>({type:document.getElementById('pt'+i).value,date:document.getElementById('pd'+i).value,value:document.getElementById('pv'+i).value}));if(entries.some(e=>!validEntry(e.value,e.date,e.type))){alert('Zkontroluj všechny hodnoty a data. Každý odečet musí být vyplněný.');return;}const id=newId();entries.forEach((e,i)=>data.readings.push({...e,id:id+i,value:Number(e.value.trim().replace(',','.'))}));save();go('home');notify('Odečty uloženy');};
 }catch(e){if(box.isConnected&&request===pending){form.hidden=false;info.textContent='Fotografii se nepodařilo načíst. Zkus to znovu nebo zadej odečet ručně.';}}}
 cam.onchange=()=>selected(cam.files);gal.onchange=()=>selected(gal.files);
 form.onsubmit=e=>{e.preventDefault();if(!validEntry(value.value,date.value,type.value)){alert('Zadej platný nezáporný stav měřidla a datum.');return;}data.readings.push({id:newId(),type:type.value,date:date.value,value:Number(value.value.trim().replace(',','.'))});save();go('home');notify('Odečet uložen');};
}

function history(){
 page('history');const a=document.getElementById('app'),types=Object.keys(TYPES).filter(t=>data.readings.some(r=>r.type===t)||data.enabled.includes(t));
 const chosen=types.includes(window._historyType)?window._historyType:types[0]||'elektrina';
 const readings=sortedReadings(chosen),m=TYPES[chosen],{monthly,consumption}=monthlyData(readings),months=Object.keys(monthly).sort().reverse();
 let html=heading('Historie odečtů','Všechny záznamy a spotřeba v čase.')+'<section class="card filter-card">'+meterIcon(chosen)+'<div>'+selectMeter('historyType',types,chosen)+'<span class="muted">'+readings.length+' uložených odečtů</span></div></section>';
 if(!readings.length)html+=empty('Zatím žádné odečty','Přidej první odečet tohoto měřidla.')+'<button class="btn full" id="historyAdd">'+icon('add')+' Přidat odečet</button>';
 else{
  const latestMonth=months[0];
  html+='<div class="summary-pair"><div class="card summary-card"><span class="mini-label">POSLEDNÍ STAV</span><strong>'+num(readings.at(-1).value)+' <small>'+m[2]+'</small></strong><span class="muted">'+esc(dateLabel(readings.at(-1).date))+'</span></div><div class="card summary-card"><span class="mini-label">POSLEDNÍ MĚSÍC</span><strong>'+(latestMonth?num(monthly[latestMonth])+' <small>'+m[2]+'</small>':'—')+'</strong><span class="muted">'+(latestMonth?esc(monthLabel(latestMonth)):'Potřeba dvou odečtů')+'</span></div></div>';
  if(months.length)html+='<details class="card monthly-details"><summary><b>Měsíční spotřeba</b><span>'+months.length+' měs.</span></summary>'+months.map(mo=>'<div class="monthly-row"><span>'+esc(monthLabel(mo))+'</span><b>'+num(monthly[mo])+' '+m[2]+'</b></div>').join('')+'<p class="muted">Rozdíl se přiřazuje k měsíci novějšího odečtu.</p></details>';
  html+='<div class="section-title"><h2>Jednotlivé odečty</h2><button class="text-btn" id="historyAdd">'+icon('add')+' Nový</button></div><div class="reading-list">';
  readings.slice().reverse().forEach((r,i)=>{
   const has=consumption.has(String(r.id)),delta=has?'<span class="delta">+'+num(consumption.get(String(r.id)))+' '+m[2]+'</span>':readings[0]===r?'<span class="muted">Výchozí stav</span>':'<span class="muted">Pokles stavu</span>';
   html+='<article class="card log-card"><div class="log-top"><div><span class="log-date">'+esc(dateLabel(r.date))+'</span><strong>'+num(r.value)+' <small>'+m[2]+'</small></strong></div><button class="icon-btn edit-btn" aria-label="Upravit odečet '+esc(dateLabel(r.date))+'" data-edit-reading="'+esc(r.id)+'">'+icon('edit')+'</button></div><div class="log-bottom"><span>Spotřeba</span>'+delta+'</div></article>';
  });
  html+='</div>';
 }
 a.innerHTML=html;document.getElementById('historyType').onchange=e=>{window._historyType=e.target.value;history();};
 const b=document.getElementById('historyAdd');if(b)b.onclick=()=>{if(data.enabled.includes(chosen))add(chosen);else go("settings");};
 a.querySelectorAll('[data-edit-reading]').forEach(b=>b.onclick=()=>editReading(b.dataset.editReading));
}
function editReading(id){const r=data.readings.find(x=>String(x.id)===String(id));if(!r)return;page('history');const a=document.getElementById('app'),types=[...new Set([...data.enabled,r.type])].filter(t=>TYPES[t]);
 a.innerHTML='<button class="text-btn back-btn" id="backHistory">'+icon('back')+' Historie</button>'+heading('Upravit odečet','Změň pouze údaje tohoto záznamu.')+'<form class="card entry-card" id="editForm"><label for="editType">Měřidlo</label><select id="editType">'+types.map(t=>'<option value="'+t+'" '+(t===r.type?'selected':'')+'>'+esc(TYPES[t][1])+'</option>').join('')+'</select><label for="editDate">Datum</label><input id="editDate" type="date" required value="'+esc(r.date)+'"><label for="editValue">Stav měřidla</label><input id="editValue" inputmode="decimal" value="'+esc(r.value)+'"><div class="row"><button class="btn" type="submit" id="saveEdit">'+icon('check')+' Uložit změny</button><button type="button" class="btn secondary" id="cancelEdit">Zrušit</button></div></form>';
 const cancel=()=>go('history');document.getElementById('backHistory').onclick=cancel;document.getElementById('cancelEdit').onclick=cancel;document.getElementById('editForm').onsubmit=e=>{e.preventDefault();const v=document.getElementById('editValue').value,d=document.getElementById('editDate').value,t=document.getElementById('editType').value;if(!validEntry(v,d,t)){alert('Zkontroluj datum a nezápornou hodnotu.');return;}r.value=Number(v.trim().replace(',','.'));r.date=d;r.type=t;window._historyType=t;save();go('history');notify('Změny uloženy');};
}

function chartStep(max){
 if(!Number.isFinite(max)||max<=0)return 1;
 const rough=max/4,power=10**Math.floor(Math.log10(rough)),normalized=rough/power;
 const chosen=[1,2,2.5,5,10].find(n=>n>=normalized)||10;
 return chosen*power;
}
function axisNumber(v){
 if(v>=1000000)return num(v/1000000,1)+' mil.';
 if(v>=1000)return num(v/1000,1)+' tis.';
 return num(v,v<1?5:3);
}
function monthOrdinal(value){const [y,m]=value.split('-').map(Number);return y*12+m;}
function graphMarkup(months,monthly,unit,mode,selected){
 const W=350,H=225,left=49,right=10,top=13,bottom=188,plot=W-left-right,high=bottom-top;
 const peak=Math.max(0,...months.map(m=>monthly[m])),step=chartStep(peak),ceiling=step*4;
 const width=plot/months.length,barWidth=Math.min(32,width*.62);
 const points=months.map((m,i)=>({m,x:left+width*(i+.5),y:bottom-(monthly[m]/ceiling)*high,v:monthly[m]}));
 const selectedPoint=points.find(p=>p.m===selected)||points.at(-1),grid=Array.from({length:5},(_,i)=>{const y=bottom-i*high/4;return '<line class="axis-grid" x1="'+left+'" y1="'+y+'" x2="'+(W-right)+'" y2="'+y+'"/><text class="axis-label" text-anchor="end" x="'+(left-6)+'" y="'+(y+4)+'">'+esc(axisNumber(step*i))+'</text>';}).join('');
 const xLabels=points.map((p,i)=>{const spacing=months.length<=6?1:Math.ceil((months.length-1)/5);if(i!==0&&i!==months.length-1&&(i%spacing!==0||months.length-1-i<spacing*.6))return '';return '<text class="axis-label month-axis" text-anchor="middle" x="'+p.x+'" y="'+(bottom+19)+'">'+esc(p.m.slice(5)+'/'+p.m.slice(2,4))+'</text>';}).join('');
 let shapes='';
 if(mode==='bars'){shapes=points.map(p=>{const h=Math.max(0,bottom-p.y);return '<rect class="graph-bar '+(p.m===selected?'selected':'')+'" x="'+(p.x-barWidth/2)+'" y="'+p.y+'" width="'+barWidth+'" height="'+h+'" rx="'+Math.min(5,h/2)+'"/>'+(h===0?'<circle class="zero-dot" cx="'+p.x+'" cy="'+bottom+'" r="2.5"/>':'');}).join('');}
 else{
  // Missing calendar months are gaps, not zero readings or interpolated trend.
  const groups=[];for(const p of points){const g=groups.at(-1);if(g&&monthOrdinal(p.m)-monthOrdinal(g.at(-1).m)===1)g.push(p);else groups.push([p]);}
  shapes=groups.map(g=>{const d=g.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');if(g.length===1)return '';return '<path class="trend-area" d="'+d+' L'+g.at(-1).x+' '+bottom+' L'+g[0].x+' '+bottom+' Z" fill="url(#chartFade)"/><path class="trend-path" d="'+d+'"/>';}).join('');
  shapes+=points.map(p=>'<circle class="graph-dot '+(p.m===selected?'selected':'')+'" cx="'+p.x+'" cy="'+p.y+'" r="'+(p.m===selected?5:3.3)+'"/>').join('');
 }
 const focus=selectedPoint?'<line class="selected-guide" x1="'+selectedPoint.x+'" y1="'+top+'" x2="'+selectedPoint.x+'" y2="'+bottom+'"/>':'';
 const hits=points.map(p=>'<rect class="chart-hit" data-chart-month="'+esc(p.m)+'" x="'+(p.x-width/2)+'" y="'+top+'" width="'+width+'" height="'+(high+17)+'"><title>'+esc(monthLabel(p.m)+': '+num(p.v)+' '+unit)+'</title></rect>').join('');
 return '<svg class="consumption-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc((mode==='bars'?'Sloupcový':'Spojnicový')+' graf měsíční spotřeby v '+unit)+'"><defs><linearGradient id="chartFade" x1="0%" x2="0%" y1="0%" y2="100%"><stop offset="0%" stop-color="var(--chart-color)" stop-opacity=".2"/><stop offset="100%" stop-color="var(--chart-color)" stop-opacity=".015"/></linearGradient></defs>'+grid+focus+shapes+xLabels+hits+'</svg>';
}
function chartMode(){try{return localStorage.getItem('mojeMeridlaChartMode')==='bars'?'bars':'trend';}catch{return 'trend';}}
function chartRange(){return window._statsRange===6?6:12;}
function stats(){
 page('stats');const a=document.getElementById('app'),types=Object.keys(TYPES).filter(t=>data.enabled.includes(t)||data.readings.some(r=>r.type===t));
 const chosen=types.includes(window._statsType)?window._statsType:types[0]||'elektrina',m=TYPES[chosen],readings=sortedReadings(chosen),{monthly}=monthlyData(readings);
 const months=Object.keys(monthly).sort().slice(-chartRange());let mode=chartMode();let selected=months.includes(window._chartMonth)?window._chartMonth:months.at(-1);
 let html=heading('Statistiky','Sleduj vývoj spotřeby jednotlivých měřidel.')+'<section class="card filter-card">'+meterIcon(chosen)+'<div>'+selectMeter('statsType',types,chosen)+'<span class="muted">Vývoj zaznamenané měsíční spotřeby</span></div></section>';
 if(months.length){const lm=months.at(-1),lv=monthly[lm],pm=months.at(-2),pv=pm?monthly[pm]:null,diff=pv===null?null:lv-pv;
 const compare=diff===null?'První vypočtený měsíc':diff===0?'Beze změny':pv===0?'Rozdíl '+(diff>0?'+':'')+num(diff)+' '+m[2]:(diff>0?'+':'−')+num(Math.abs(diff/pv*100),1)+' % proti '+monthLabel(pm,true);
 const sorted=months.slice().sort((x,y)=>monthly[x]-monthly[y]);
 html+='<section class="card stats-hero"><span class="mini-label">POSLEDNÍ MĚSÍC • '+esc(monthLabel(lm).toLocaleUpperCase('cs'))+'</span><div class="stats-number">'+num(lv)+' <small>'+m[2]+'</small></div><span class="change '+(diff>0?'up':diff<0?'down':'')+'">'+esc(compare)+'</span></section>';

 html+='<section class="card chart-card pro-chart"><div class="section-title chart-title"><div><h2>Vývoj spotřeby</h2><p class="muted">Měsíční údaje • '+esc(m[2])+'</p></div><div class="chart-switch" role="group" aria-label="Typ grafu"><button type="button" data-chart-mode="trend" aria-pressed="'+(mode==='trend')+'" aria-label="Spojnicový graf">'+icon('stats')+'</button><button type="button" data-chart-mode="bars" aria-pressed="'+(mode==='bars')+'" aria-label="Sloupcový graf"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="7" width="4" height="14" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg></button></div></div><div class="chart-range-row"><div class="range-switch" role="group" aria-label="Počet měsíců"><button type="button" data-chart-range="6" aria-pressed="'+(chartRange()===6)+'">6 měs.</button><button type="button" data-chart-range="12" aria-pressed="'+(chartRange()===12)+'">12 měs.</button></div><span class="chart-unit">'+esc(m[2])+'</span></div><div class="chart-insight"><div><span class="mini-label">VYBRANÝ MĚSÍC</span><strong id="chartValue">'+num(monthly[selected])+' <small>'+esc(m[2])+'</small></strong></div><label class="sr-only" for="chartMonth">Vybraný měsíc</label><select id="chartMonth" class="chart-month-select">'+months.map(mo=>'<option value="'+esc(mo)+'" '+(mo===selected?'selected':'')+'>'+esc(monthLabel(mo))+'</option>').join('')+'</select></div><div id="chartVisual">'+graphMarkup(months,monthly,m[2],mode,selected)+'</div><p class="chart-note muted">Klepni na bod nebo sloupec a zobrazíš přesnou hodnotu. Mezery v datech nejsou nulovou spotřebou.</p><details class="chart-details"><summary>Hodnoty podle měsíců</summary>'+months.slice().reverse().map(mo=>'<div class="monthly-row"><span>'+esc(monthLabel(mo))+'</span><b>'+num(monthly[mo])+' '+esc(m[2])+'</b></div>').join('')+'</details><p class="muted chart-note chart-method">Spotřeba je rozdíl po sobě jdoucích odečtů, přiřazený k měsíci novějšího odečtu.</p></section>';
 html+='<div class="summary-pair"><div class="card summary-card"><span class="mini-label">NEJNIŽŠÍ SPOTŘEBA</span><strong>'+num(monthly[sorted[0]])+' <small>'+m[2]+'</small></strong><span class="muted">'+esc(monthLabel(sorted[0]))+'</span></div><div class="card summary-card"><span class="mini-label">NEJVYŠŠÍ SPOTŘEBA</span><strong>'+num(monthly[sorted.at(-1)])+' <small>'+m[2]+'</small></strong><span class="muted">'+esc(monthLabel(sorted.at(-1)))+'</span></div></div>';
 }else html+=empty('Zatím málo údajů','Pro výpočet spotřeby zadej alespoň dva odečty stejného měřidla.')+'<button class="btn full" id="statsAdd">'+icon('add')+' Přidat odečet</button>';
 a.innerHTML=html;document.getElementById('statsType').onchange=e=>{window._statsType=e.target.value;window._chartMonth=null;stats();};if(months.length){
  const visual=document.getElementById('chartVisual'),monthSelect=document.getElementById('chartMonth'),value=document.getElementById('chartValue');
  function chooseMonth(mo){if(!months.includes(mo))return;selected=mo;window._chartMonth=mo;monthSelect.value=mo;value.innerHTML=num(monthly[mo])+' <small>'+esc(m[2])+'</small>';draw();}
  function draw(){visual.innerHTML=graphMarkup(months,monthly,m[2],mode,selected);visual.querySelectorAll('[data-chart-month]').forEach(node=>node.onclick=()=>chooseMonth(node.dataset.chartMonth));}
  monthSelect.onchange=()=>chooseMonth(monthSelect.value);draw();
  a.querySelectorAll('[data-chart-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.chartMode;try{localStorage.setItem('mojeMeridlaChartMode',mode);}catch{}a.querySelectorAll('[data-chart-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.chartMode===mode)));draw();});
  a.querySelectorAll('[data-chart-range]').forEach(b=>b.onclick=()=>{window._statsRange=Number(b.dataset.chartRange);stats();});
 }
 const b=document.getElementById('statsAdd');if(b)b.onclick=()=>{if(data.enabled.includes(chosen))add(chosen);else go('settings');};
}
function downloadFile(blob,name){const u=URL.createObjectURL(blob),x=document.createElement("a");x.href=u;x.download=name;document.body.appendChild(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function exportJSON(){downloadFile(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),"moje-odecet-zaloha.json");}
function validBackup(x){
 if(!x||!Array.isArray(x.readings)||!Array.isArray(x.enabled))return false;
 return x.readings.every(r=>r&&TYPES[r.type]&&typeof r.date==="string"&&r.date.length>=10&&Number.isFinite(Number(r.value))&&Number(r.value)>=0);
}
function applyBackup(x){
 if(!validBackup(x)){alert("Soubor nemá platný formát zálohy MŮJ ODEČET.");return false;}
 if(!confirm("Import nahradí všechny současné odečty a nastavení. Před pokračováním doporučuji vytvořit zálohu. Chceš pokračovat?"))return false;
 window.MeterCloud?.imported();
 data={readings:x.readings.map((r,i)=>({...r,id:r.id??(Date.now()+i),value:Number(r.value)})),enabled:x.enabled.filter(t=>TYPES[t])};
 if(!data.enabled.length)data.enabled=Object.keys(TYPES);
 save();alert("Záloha byla úspěšně importována.");home();return true;
}
function importJSONFile(file){
 if(!file)return;
 const reader=new FileReader();
 reader.onload=()=>{try{applyBackup(JSON.parse(reader.result));}catch(e){alert("Soubor JSON se nepodařilo načíst.");}};
 reader.readAsText(file);
}
function exportExcel(){
 if(!window.XLSX){alert("Knihovna pro Excel se nenačetla. Zkontroluj připojení k internetu a zkus to znovu.");return;}
 const rows=data.readings.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(r=>({Datum:r.date,Měřidlo:TYPES[r.type]?.[1]||r.type,Typ:r.type,Hodnota:Number(r.value),Jednotka:TYPES[r.type]?.[2]||""}));
 const meters=data.enabled.map(t=>({Typ:t,Měřidlo:TYPES[t][1],Aktivní:"Ano"}));
 const wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{Datum:"",Měřidlo:"",Typ:"",Hodnota:"",Jednotka:""}]),"Odečty");
 XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(meters),"Nastavení");
 const bytes=XLSX.write(wb,{bookType:"xlsx",type:"array"});
 downloadFile(new Blob([bytes],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),"moje-odecet-zaloha.xlsx");
}
function importExcelFile(file){
 if(!file)return;
 if(!window.XLSX){alert("Knihovna pro Excel se nenačetla. Zkontroluj připojení k internetu a zkus to znovu.");return;}
 const reader=new FileReader();
 reader.onload=()=>{try{
  const wb=XLSX.read(reader.result,{type:"array",cellDates:true});
  const sheet=wb.Sheets["Odečty"]||wb.Sheets[wb.SheetNames[0]];
  if(!sheet)throw new Error("Chybí list s odečty.");
  const rows=XLSX.utils.sheet_to_json(sheet,{defval:""});
  const key=x=>String(x??"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const parsed=rows.map((row,i)=>{
   const keys=Object.keys(row),get=(...names)=>{const k=keys.find(k=>names.includes(key(k)));return k===undefined?undefined:row[k];};
   let type=get("typ","type","klic meridla","kod meridla");
   const meter=get("meridlo","meridla","nazev meridla");
   if(!TYPES[type])type=Object.keys(TYPES).find(t=>key(TYPES[t][1])===key(meter));
   if(!TYPES[type])throw new Error("Neznámý typ měřidla na řádku "+(i+2)+". Použij sloupec Typ nebo Měřidlo.");
   let date=get("datum","date");
   if(date instanceof Date&&!isNaN(date))date=date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");
   else if(typeof date==="number"&&date>20000&&date<80000){const d=XLSX.SSF.parse_date_code(date);date=d.y+"-"+String(d.m).padStart(2,"0")+"-"+String(d.d).padStart(2,"0");}
   else date=String(date||"").slice(0,10);
   const value=Number(String(get("hodnota","stav","value","odecet","odecetni stav")??"").replace(/\s/g,"").replace(",","."));
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(value)||value<0)throw new Error("Neplatné datum nebo hodnota na řádku "+(i+2)+".");
   return {id:Date.now()+i,type,date,value};
  });
  if(!parsed.length)throw new Error("V souboru nejsou žádné odečty.");
  const settingsSheet=wb.Sheets["Nastavení"],enabled=[];
  if(settingsSheet){XLSX.utils.sheet_to_json(settingsSheet,{defval:""}).forEach(row=>{const type=row.Typ||row.typ;if(TYPES[type]&&!enabled.includes(type))enabled.push(type);});}
  applyBackup({readings:parsed,enabled:enabled.length?enabled:Object.keys(TYPES)});
 }catch(e){alert("Import Excelu se nepodařil: "+(e.message||"zkontroluj strukturu souboru."));}};
 reader.readAsArrayBuffer(file);
}
function settings(){
 page('settings');const a=document.getElementById("app");let h=heading('Nastavení','Přizpůsob si měřidla, vzhled a zálohu dat.')+"<section class='card life-os-card' id='cloudMount'><p class='muted'>Načítám Life OS…</p></section><div class='card'><b>Barva aplikace</b><p class='muted'>Vyber hlavní barvu aplikace, tlačítek a grafů.</p><div class='accent-options'>";
 const accents={blue:["Modrá","#1565c0"],yellow:["Žlutá","#d6a400"],red:["Červená","#d32f2f"],orange:["Oranžová","#ef6c00"],pastelblue:["Pastelově modrá","#80c4e8"],green:["Zelená","#2e8b57"]};
 const currentAccent=readAccent();
 Object.keys(accents).forEach(k=>h+="<button type='button' class='accent-choice' data-accent-choice='"+k+"' aria-pressed='"+(k===currentAccent?"true":"false")+"' title='"+accents[k][0]+"' style='--swatch:"+accents[k][1]+"'><span class='accent-dot'></span><span>"+accents[k][0]+"</span>"+(k===currentAccent?" ✓":"")+"</button>");
 h+="</div></div><div class='card'><b>Zobrazená měřidla</b>";
 Object.keys(TYPES).forEach(t=>{const active=data.enabled.indexOf(t)>=0;h+="<div class='meter-order-row'><label><input type='checkbox' data-meter='"+t+"' "+(active?"checked":"")+"> "+meterIcon(t)+" "+TYPES[t][1]+"</label><div class='meter-order-buttons'>"+(active?"<button type='button' class='order-btn' data-move-meter='"+t+"' data-direction='-1' aria-label='Posunout "+TYPES[t][1]+" nahoru' "+(data.enabled.indexOf(t)===0?"disabled":"")+">▲</button><button type='button' class='order-btn' data-move-meter='"+t+"' data-direction='1' aria-label='Posunout "+TYPES[t][1]+" dolů' "+(data.enabled.indexOf(t)===data.enabled.length-1?"disabled":"")+">▼</button>":"")+"</div></div>";});
 h+="<p class='muted'>Pořadí nastav šipkami. Změna se uloží automaticky.</p></div><div class='card'><b>Záloha a obnova</b><p class='muted'>Záloha obsahuje odečty a nastavení měřidel, nikoli fotografie. Import nahradí stávající data.</p><button class='btn' id='exportJSON'>Export do JSON</button><button class='btn secondary' id='importJSON'>Import z JSON</button><input id='jsonFile' type='file' accept='.json,application/json' hidden><hr><button class='btn' id='exportExcel'>Export do Excelu (.xlsx)</button><button class='btn secondary' id='importExcel'>Import z Excelu (.xlsx)</button><input id='excelFile' type='file' accept='.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel' hidden></div>";
 a.innerHTML=h;
 const cloudHost=document.getElementById("cloudMount");if(window.MeterCloud)window.MeterCloud.mount(cloudHost,savedMeterSnapshot);else cloudHost.innerHTML="<p>Cloudová synchronizace není načtená. Obnov aplikaci.</p>";
 a.querySelectorAll("[data-accent-choice]").forEach(b=>b.onclick=()=>{applyAccent(b.dataset.accentChoice);settings();});
 a.querySelectorAll("[data-meter]").forEach(c=>c.onchange=function(){const checked=Object.keys(TYPES).filter(t=>a.querySelector("[data-meter='"+t+"']").checked);if(!checked.length){this.checked=true;return;}const next=data.enabled.filter(t=>checked.includes(t));Object.keys(TYPES).forEach(t=>{if(checked.includes(t)&&!next.includes(t))next.push(t);});data.enabled=next;save();settings();});
 a.querySelectorAll("[data-move-meter]").forEach(b=>b.onclick=function(){const i=data.enabled.indexOf(this.dataset.moveMeter),j=i+Number(this.dataset.direction);if(i<0||j<0||j>=data.enabled.length)return;[data.enabled[i],data.enabled[j]]=[data.enabled[j],data.enabled[i]];save();settings();});
 document.getElementById("exportJSON").onclick=exportJSON;
 document.getElementById("importJSON").onclick=()=>document.getElementById("jsonFile").click();
 document.getElementById("jsonFile").onchange=e=>importJSONFile(e.target.files[0]);
 document.getElementById("exportExcel").onclick=exportExcel;
 document.getElementById("importExcel").onclick=()=>document.getElementById("excelFile").click();
 document.getElementById("excelFile").onchange=e=>importExcelFile(e.target.files[0]);
}
const ACCENTS={blue:"#1565c0",yellow:"#d6a400",red:"#d32f2f",orange:"#ef6c00",pastelblue:"#80c4e8",green:"#2e8b57"};
function readAccent(){try{const v=localStorage.getItem("mojeMeridlaAccent");return ACCENTS[v]?v:"blue";}catch(e){return "blue";}}
function applyAccent(key){
 const chosen=ACCENTS[key]?key:"blue";document.body.dataset.accent=chosen;
 try{localStorage.setItem("mojeMeridlaAccent",chosen);}catch(e){}
 // Android's native bars use theme-color; where edge-to-edge is available,
 // paint the safe area with the same accent independently of the neutral nav.
 const color=(typeof getComputedStyle==='function'?getComputedStyle(document.body).getPropertyValue('--brand').trim():'')||ACCENTS[chosen];
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=color;
 document.documentElement.style.setProperty('--system-bar-color',color);
 document.documentElement.style.backgroundColor=color;
}
function applyTheme(theme){
 const chosen=theme==="dark"?"dark":"light";document.body.dataset.theme=chosen;
 const b=document.getElementById("themeToggle");if(b){b.innerHTML=icon(chosen==="dark"?"sun":"moon");b.setAttribute("aria-label",chosen==="dark"?"Zapnout světlý režim":"Zapnout tmavý režim");b.title=chosen==="dark"?"Zapnout světlý režim":"Zapnout tmavý režim";}
 applyAccent(readAccent());
}
function toggleTheme(){const next=document.body.dataset.theme==="dark"?"light":"dark";try{localStorage.setItem("mojeMeridlaTheme",next);}catch(e){}applyTheme(next);}
document.addEventListener("DOMContentLoaded",function(){load();let theme="light";try{theme=localStorage.getItem("mojeMeridlaTheme")||"light";}catch(e){}applyTheme(theme);document.getElementById("themeToggle").onclick=toggleTheme;document.querySelectorAll("nav button").forEach(b=>{b.querySelector('.nav-icon').innerHTML=icon(b.dataset.page);b.onclick=()=>go(b.dataset.page);});const config=document.getElementById("settings");config.innerHTML=icon('settings');config.onclick=()=>go('settings');window.MeterCloud?.start(savedMeterSnapshot);home();if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});});
