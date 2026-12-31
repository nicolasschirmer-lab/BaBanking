import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDashboardGateway} from '../src/core/maestro-dashboard-gateway.js';
for(const mode of ['session','dashboard:read','task:read']){
 test('dashboard rejects revoked '+mode+' during collection',async()=>{
  let revoked=false;
  const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'a'};
  const read=createDashboardGateway({
   authenticate:async()=>revoked&&mode==='session'?null:{id:'u',tenantId:'t'},
   authorize:async request=>!(revoked&&request.action===mode),
   listTaskScopes:async()=>[task],
   orchestrator:{status:async()=>{revoked=true;return task;}}
  });
  await assert.rejects(read({credential:'token',projectId:'p'}),mode==='session'?/UNAUTHENTICATED/:/FORBIDDEN/);
 });
}
