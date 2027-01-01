import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDashboardGateway} from '../src/core/maestro-dashboard-gateway.js';
const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'sentinelle'};
function fixture(overrides={}){
 let reads=0;
 const read=createDashboardGateway({authenticate:async c=>c==='valid'?{id:'u',tenantId:'t'}:null,authorize:async()=>true,listTaskScopes:async()=>[task],orchestrator:{status:async s=>{reads++;return {...s,state:'completed',quality:'GO',receipt:'github:fixture',expectedCommit:'a'.repeat(40)};}},...overrides});
 return {read,reads:()=>reads};
}
test('gateway derives tenant from authenticated principal and returns scoped verdict',async()=>{
 const f=fixture();const d=await f.read({credential:'valid',projectId:'p',tenantId:'other'});assert.equal(d.tenantId,'t');assert.equal(d.counts.GO,1);assert.equal(f.reads(),1);
});
test('gateway rejects missing credentials and denied project or task before status read',async()=>{
 for(const [overrides,credential,error] of [[{},'bad',/UNAUTHENTICATED/],[{authorize:async()=>false},'valid',/FORBIDDEN/],[{authorize:async x=>x.action==='dashboard:read'},'valid',/FORBIDDEN/]]){
 const f=fixture(overrides);await assert.rejects(f.read({credential,projectId:'p'}),error);assert.equal(f.reads(),0);
 }
});
test('gateway rejects foreign task scopes and oversized lists',async()=>{
 for(const tasks of [[{...task,tenantId:'other'}],[{...task,projectId:'other'}],Array(1001).fill(task)]){
 const f=fixture({listTaskScopes:async()=>tasks});await assert.rejects(f.read({credential:'valid',projectId:'p'}),/INVALID_TASK/);assert.equal(f.reads(),0);
 }
});
