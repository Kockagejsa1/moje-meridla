const assert=require('node:assert/strict'),{webcrypto}=require('node:crypto'),create=require('../meter-cloud.js');
const copy=x=>JSON.parse(JSON.stringify(x));
const storageMap=new Map(),storage={getItem:k=>storageMap.get(k)||null,setItem:(k,v)=>storageMap.set(k,v),removeItem:k=>storageMap.delete(k)};
let network=true,remote=null,patches=0,refreshes=0,requests=0;
const original={readings:[{id:1,type:'elektrina',date:'2026-11-30',value:100},{id:2,type:'elektrina',date:'2026-12-31',value:145}],enabled:['elektrina']};
let local=copy(original);
const fakeSession=()=>({access_token:'access-'+refreshes,refresh_token:'refresh-'+refreshes,expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'test-owner'}});
const res=(body,status=200)=>({ok:status<300,status,json:async()=>copy(body)});
const fetch=async(url,o)=>{
 requests++;if(!network)throw Error('offline');const u=new URL(url),body=o.body?JSON.parse(o.body):null;
 if(u.pathname==='/auth/v1/token'){
  if(u.searchParams.get('grant_type')==='refresh_token'){assert.equal(body.refresh_token,'refresh-'+refreshes);refreshes++;}
  else assert.equal(u.searchParams.get('grant_type'),'password');
  return res(fakeSession());
 }
 assert.equal(o.headers.Authorization,'Bearer access-'+refreshes);
 if(u.pathname==='/auth/v1/logout')return res(null,204);
 assert.equal(u.pathname,'/rest/v1/meter_state');
 if(o.method==='GET')return res(remote?[remote]:[]);
 if(o.method==='POST'){assert.equal(remote,null);remote={payload:copy(body.payload),revision:1,updated_at:'2026-12-23T19:00:00Z'};return res([remote],201);}
 if(o.method==='PATCH'){
  assert.equal(u.searchParams.get('revision'),'eq.'+remote.revision);patches++;
  remote={payload:copy(body.payload),revision:remote.revision+1,updated_at:'2026-12-23T19:00:30Z'};return res([remote]);
 }
 throw Error('unexpected');
};
const mk=()=>create({fetch,confirm:()=>true,storage,crypto:webcrypto,online:()=>network});
(async()=>{
 let c=mk();c.start(()=>local);await c.login('a@example.test','not-stored-test-password');
 await assert.rejects(c.enable(local),/Nejprve stiskni/);
 await c.upload(local);assert.equal(patches,0);
 const mismatch=copy(local);mismatch.readings[0].value=101;await assert.rejects(c.enable(mismatch),/Nejprve stiskni/);
 assert.equal(await c.enable(local,()=>false),false);assert.equal(c.getAuto(),false);
 await c.enable(local);assert.ok(c.getAuto());assert.equal(storageMap.size,1);assert.ok(![...storageMap.values()][0].includes('not-stored-test-password'));
 local.readings.push({id:3,type:'elektrina',date:'2027-01-31',value:180});const old=JSON.stringify(local);
 c.changed();await c.flush();assert.equal(remote.payload.readings.length,3);assert.equal(patches,1);assert.equal(JSON.stringify(local),old);
 await c.flush();assert.equal(patches,1);
 network=false;local.readings[2].value=181;c.changed();await c.flush();assert.equal(patches,1);assert.ok(c.getAuto());
 network=true;await c.flush();assert.equal(patches,2);assert.equal(remote.payload.readings.at(-1).value,181);
 // A fresh browser launch resumes only the already enabled account and stored baseline.
 let cfg=JSON.parse([...storageMap.values()][0]);cfg.session.expires_at=1;storageMap.set([...storageMap.keys()][0],JSON.stringify(cfg));
 c=mk();c.start(()=>local);local.readings[2].value=182;await c.flush();assert.equal(refreshes,1);assert.equal(patches,3);assert.equal(remote.payload.readings.at(-1).value,182);
 assert.equal(JSON.parse([...storageMap.values()][0]).session.refresh_token,'refresh-1');
 // Another device uploads a newer cloud revision: never overwrite it.
 remote.revision++;remote.payload.readings[1].value=150;local.readings[2].value=183;await c.flush();
 assert.equal(patches,3);assert.equal(remote.payload.readings[1].value,150);assert.equal(c.getAuto(),false);assert.equal(storageMap.size,0);
 // Reconcile explicitly; imported replacement disarms even if IDs are unchanged.
 local=copy(remote.payload);await c.enable(local);c.imported();local=copy(original);await c.flush();assert.equal(patches,3);assert.equal(storageMap.size,0);
 // Deleting cloud records locally cannot trigger an automatic overwrite.
 local=copy(remote.payload);await c.enable(local);local.readings.pop();await c.flush();assert.equal(patches,3);assert.equal(c.getAuto(),false);assert.equal(remote.payload.readings.length,3);
 console.log('PASS: opt-in + equal baseline, persistent refresh, automatic updates, no duplicates, offline recovery, conflict stop, imports and missing cloud rows protected.');
})().catch(e=>{console.error(e);process.exitCode=1;});
