import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTaskManager} from '../src/core/maestro-task-manager.js';
test('manager routes scoped tasks without dispatching',async()=>{
 const scope={tenantId:'t',projectId:'p',runId:'r',key:'k'};
 let task={...scope,agent:'architecte',state:'pending',version:0},allowed=true,claim=true,recorded;
 const manager=createTaskManager({store:{read:async()=>task,claim:async()=>claim,record:async(s,v,r)=>{recorded=r;}},authorize:async()=>allowed,adapters:{architecte:{lookup:async()=>({...scope,receipt:'proof',outcome:'completed'}),verify:async()=>true}}});
 assert.equal((await manager.advance(scope)).action,'claimed');
 claim=false;
 assert.equal((await manager.advance(scope)).reason,'STALE_CLAIM');
 allowed=false;
 assert.equal((await manager.advance(scope)).reason,'FORBIDDEN');
 allowed=true;task={...task,state:'running'};
 assert.equal((await manager.advance(scope)).action,'confirm');
 assert.equal(recorded.receipt,'proof');
 await assert.rejects(manager.advance({...scope,tenantId:'other'}),/INVALID_SCOPE/);
 task={...task,agent:'sentinelle'};
 assert.equal((await manager.advance(scope)).reason,'ADAPTER_UNAVAILABLE');
});
