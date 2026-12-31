import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requestMaestro} from '../src/core/maestro-api-client.js';
const base={projectId:'p',credential:'token'};
test('allowed routes use fixed methods and protected transport',async()=>{
 for(const endpoint of ['dashboard','anomalies','recovery','supervision','supervision/start','supervision/stop']){
  const data=await requestMaestro({...base,endpoint,runId:'r&x',fetchImpl:async(url,options)=>{
   assert.equal(url,'/api/maestro/'+endpoint+'?projectId=p'+(endpoint==='recovery'?'&runId=r%26x':''));
   assert.equal(options.method,endpoint.startsWith('supervision/')?'POST':'GET');
   assert.equal(options.headers.Authorization,'Bearer token');assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');
   return {ok:true,json:async()=>({ok:true})};
  }});assert.deepEqual(data,{ok:true});
 }
});
test('unknown route or missing credentials rejected before transport',async()=>{
 for(const args of [{endpoint:'../other'},{endpoint:'dashboard',credential:''},{endpoint:'recovery'}]){
  await assert.rejects(requestMaestro({...base,...args,fetchImpl:()=>assert.fail('unexpected request')}),/INVALID_REQUEST/);
 }
});
test('authorization and transport failures retain distinct errors',async()=>{
 for(const status of [401,403,500]){
  await assert.rejects(requestMaestro({...base,endpoint:'dashboard',fetchImpl:async()=>({status,ok:false})}),status===500?/UNAVAILABLE/:/FORBIDDEN/);
 }
});
test('aborted requests cannot return data even if transport ignores cancellation',async()=>{
 const c=new AbortController();
 await assert.rejects(requestMaestro({...base,endpoint:'dashboard',signal:c.signal,fetchImpl:async()=>({ok:true,json:async()=>{c.abort();return {};}})}),/ABORTED/);
 await assert.rejects(requestMaestro({...base,endpoint:'dashboard',signal:c.signal,fetchImpl:()=>assert.fail('unexpected request')}),/ABORTED/);
});
