import '@angular/compiler';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MaestroApiService} from '../.test-build/maestro-api.service.js';

const responses={
 dashboard:s=>({tenantId:s.tenantId,projectId:s.projectId,tasks:[],totalTasks:0,counts:{GO:0,NO_GO:0,UNDETERMINED:0}}),
 anomalies:s=>({tenantId:s.tenantId,projectId:s.projectId,entries:[]}),
 recovery:s=>({tenantId:s.tenantId,projectId:s.projectId,runId:s.runId,status:'TERMINAL'})
};
for(const endpoint of Object.keys(responses)){
 for(const foreign of [true,false]){
  test(endpoint+' keeps original scope during fetch; '+(foreign?'rejects foreign response':'accepts original response'),async t=>{
   const api=new MaestroApiService();
   const scope={tenantId:'tenant-a',projectId:'project-a',runId:'run-a'};
   const initial={...scope};
   t.mock.method(globalThis,'fetch',async(url)=>{
    assert.match(url,/projectId=project-a/);
    if(endpoint==='recovery')assert.match(url,/runId=run-a/);
    Object.assign(scope,{tenantId:'tenant-b',projectId:'project-b',runId:'run-b'});
    return {ok:true,json:async()=>responses[endpoint](foreign?scope:initial)};
   });
   const result=api[endpoint](scope,'token');
   if(foreign)await assert.rejects(result,{message:'SCOPE'});
   else assert.deepEqual(await result,responses[endpoint](initial));
  });
 }
}

for(const endpoint of Object.keys(responses)){
 test(endpoint+' cookie mode validates scope and never sends Bearer',async t=>{
  const scope={tenantId:'tenant-a',projectId:'project-a',runId:'run-a'};
  const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{
   assert.equal(options.credentials,'same-origin');assert.equal(options.headers?.Authorization,undefined);
   return {ok:true,json:async()=>responses[endpoint]({...scope,tenantId:'other'})};
  });
  await assert.rejects(new MaestroApiService()[endpoint](scope,{mode:'cookie'}),{message:'SCOPE'});
  assert.equal(mock.mock.callCount(),1);
 });
}
