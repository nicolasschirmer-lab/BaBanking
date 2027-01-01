import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAgentAdapter} from '../src/core/maestro-agent-adapter.js';
test('agent identity and scope are enforced',async()=>{
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k'};
 const adapter=createAgentAdapter({agent:'sentinelle',transport:{lookup:async x=>({...x,receipt:'proof'})},verifyReceipt:async()=>true});
 const evidence=await adapter.lookup(s);
 assert.equal(evidence.agent,'sentinelle');
 assert.equal(await adapter.verify(evidence,s),true);
 assert.equal(await adapter.verify({...evidence,agent:'architecte'},s),false);
 assert.equal(await adapter.verify({...evidence,tenantId:'other'},s),false);
 assert.equal(await adapter.verify({...evidence,receipt:''},s),false);
});
