import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRecoveryHttpHandler} from '../src/core/maestro-recovery-http.js';
const scope={tenantId:'t',projectId:'p',runId:'r'};
const request=(query='projectId=p&runId=r',auth='Bearer token',method='GET')=>new Request('https://local.test/api/maestro/recovery?'+query,{method,headers:{Authorization:auth}});
function setup(overrides={}){
 const calls=[],denials=[];
 const handle=createRecoveryHttpHandler({resolveScope:async()=>scope,readRecovery:async s=>{calls.push(s);return 'MANUAL_UNKNOWN_OUTCOME';},onDenied:e=>denials.push(e),...overrides});
 return {handle,calls,denials};
}
test('authorized recovery returns scoped status without cache',async()=>{
 const f=setup(),r=await f.handle(request());
 assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');
 assert.deepEqual(await r.json(),{...scope,status:'MANUAL_UNKNOWN_OUTCOME'});assert.deepEqual(f.calls,[scope]);
});
test('missing credential, duplicate run and mutation method never read recovery',async()=>{
 const f=setup();
 for(const [req,status] of [[request(undefined,''),401],[request('projectId=p&runId=r&runId=x'),400],[request(undefined,undefined,'POST'),405]])assert.equal((await f.handle(req)).status,status);
 assert.deepEqual(f.calls,[]);
});
test('foreign project or run is denied before reading',async()=>{
 for(const foreign of [{...scope,projectId:'other'},{...scope,runId:'other'}]){
  const f=setup({resolveScope:async()=>foreign});assert.equal((await f.handle(request())).status,403);assert.deepEqual(f.calls,[]);
 }
});
test('revocation or tenant change during read suppresses response',async()=>{
 for(const changed of [null,{...scope,tenantId:'other'}]){
  let n=0;const f=setup({resolveScope:async()=>++n===1?scope:changed});
  const r=await f.handle(request());assert.equal(r.status,403);assert.deepEqual(await r.json(),{error:'FORBIDDEN'});
 }
});
test('invalid status and internal errors never leak details',async()=>{
 for(const readRecovery of [async()=>'<invalid>',async()=>{throw Error('private database path');}]){
  const r=await setup({readRecovery}).handle(request());assert.equal(r.status,500);assert.deepEqual(await r.json(),{error:'RECOVERY_UNAVAILABLE'});
 }
});
