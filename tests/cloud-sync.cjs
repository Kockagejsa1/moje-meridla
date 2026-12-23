const assert=require('node:assert/strict');
const createMeterCloud=require('../meter-cloud.js');
const copy=x=>JSON.parse(JSON.stringify(x));
let remote=null,conflict=false,mutateAfterWrite=false,raceAfterWrite=false,fetches=[],writes=0,confirmations=0;
const fakeUser='u-owner';
const response=(body,status=200)=>({ok:status<300,status,json:async()=>copy(body)});
const fetch=async(url,opt)=>{
 const route=new URL(url),path=route.pathname,body=opt.body?JSON.parse(opt.body):null;
 fetches.push({path,search:route.search,method:opt.method,auth:opt.headers.Authorization,body:body&&path.includes('meter_state')?copy(body):null});
 assert.match(opt.headers.apikey,/^sb_publishable_/);
 if(path==='/auth/v1/token'){assert.equal(route.searchParams.get('grant_type'),'password');assert.equal(opt.headers.Authorization,undefined);return response({access_token:'local-test-token',user:{id:fakeUser}});}
 assert.equal(opt.headers.Authorization,'Bearer local-test-token');
 if(path==='/auth/v1/logout'){assert.equal(route.searchParams.get('scope'),'local');return response(null,204);}
 assert.equal(path,'/rest/v1/meter_state');
 if(opt.method==='GET'){
  assert.equal(route.searchParams.get('user_id'),'eq.'+fakeUser);
  if(mutateAfterWrite&&remote){remote.revision++;mutateAfterWrite=false;}
  return response(remote?[remote]:[]);
 }
 if(opt.method==='POST'){assert.equal(body.user_id,fakeUser);assert.deepEqual(Object.keys(body).sort(),['payload','user_id']);assert.equal(remote,null);writes++;remote={payload:copy(body.payload),revision:1,updated_at:'2026-12-23T18:55:00Z'};return response([remote],201);}
 if(opt.method==='PATCH'){assert.equal(route.searchParams.get('user_id'),'eq.'+fakeUser);assert.equal(route.searchParams.get('revision'),'eq.'+remote.revision);assert.deepEqual(Object.keys(body),['payload']);if(conflict)return response([]);writes++;remote={payload:copy(body.payload),revision:remote.revision+1,updated_at:'2026-12-23T18:56:00Z'};if(raceAfterWrite)mutateAfterWrite=true;return response([remote]);}
 throw Error('Unexpected request');
};
const client=createMeterCloud({fetch,confirm:()=>{confirmations++;return true}});
const raw={readings:[{id:1,type:'elektrina',date:'2026-12-01',value:102,privateExtra:'not sent'},{id:2,type:'plyn',date:'2026-12-04',value:20.1}],enabled:['elektrina','plyn'],unknown:'not sent'};
(async()=>{
 await assert.rejects(client.upload(raw),/Nejprve se přihlas/);assert.equal(fetches.length,0);
 assert.equal(await client.login('user@example.test','fake-test-password'),null);
 await assert.rejects(client.upload({readings:[],enabled:['plyn']}),/Prázdná kopie/);assert.equal(writes,0);
 const old=JSON.stringify(raw);assert.equal(await client.upload(raw,()=>false),false);assert.equal(writes,0);
 let saved=await client.upload(raw);assert.equal(saved.revision,1);assert.equal(saved.payload.readings.length,2);assert.equal(JSON.stringify(raw),old);assert.equal(saved.payload.unknown,undefined);assert.equal(saved.payload.readings[0].privateExtra,undefined);
 const edited=copy(raw);edited.readings[0].value=104;
 saved=await client.upload(edited);assert.equal(saved.revision,2);assert.equal(saved.payload.readings[0].value,104);
 const reduced=copy(edited);reduced.readings.pop();
 await assert.rejects(client.upload(reduced),/lokálně chybí/);assert.equal(writes,2);
 conflict=true;await assert.rejects(client.upload(edited),/mezitím změnila/);assert.equal(writes,2);conflict=false;
 const backup=await client.download();backup.readings[0].value=999;assert.equal((await client.download()).readings[0].value,104);
 // The server revision and payload verification must survive race conditions.
 raceAfterWrite=true;await assert.rejects(client.upload(edited),/nelze potvrdit/);raceAfterWrite=false;
 await client.logout();await assert.rejects(client.read(),/Nejprve se přihlas/);
 assert.equal(client.snapshot(raw).readings.length,2);
 assert.throws(()=>client.snapshot({readings:[{type:'plyn',date:'bad',value:1}],enabled:['plyn']}),/neplatný údaj/);
 console.log('PASS: auth required, same-account path, no empty/accidental uploads, first copy, revision-checked update, missing cloud records protected, backup read-only, logout local scope.');
})().catch(e=>{console.error(e);process.exitCode=1;});
