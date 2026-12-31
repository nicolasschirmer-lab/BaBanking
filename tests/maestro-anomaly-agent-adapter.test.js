import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyAgentAdapter} from '../src/core/maestro-anomaly-agent-adapter.js';
test('adapter enforces operation, correlation and authorization before external calls',async()=>{
 const claim={action:'claimed',tenantId:'t',projectId:'p',anomalyId:'a',expectedVersion:0,operation:'diagnose',agent:'architecte',idempotencyKey:JSON.stringify(['t','p','a',0,'diagnose'])};
 let allowed=true,submits=0,lookups=0,evidence=null;
 const adapter=createAnomalyAgentAdapter({agent:'architecte',authorize:()=>allowed,transport:{submit:async c=>{assert.deepEqual(c,claim);assert.equal(Object.isFrozen(c),true);submits++;},lookup:async()=>{lookups++;return evidence;}}});
 await adapter.submit(claim);assert.equal(submits,1);
 for(const change of [{agent:'sentinelle'},{operation:'qualify'},{expectedVersion:1},{tenantId:'other'},{idempotencyKey:'bad'},{action:'reserved'}])await assert.rejects(adapter.submit({...claim,...change}),/INVALID_CLAIM/);
 assert.equal(submits,1);
 assert.equal(await adapter.lookup(claim),null);
 evidence={...claim,receipt:'r',outcome:'success'};
 assert.deepEqual(await adapter.lookup(claim),evidence);
 evidence={...evidence,projectId:'foreign'};await assert.rejects(adapter.lookup(claim),/EVIDENCE_SCOPE_MISMATCH/);
 allowed=false;await assert.rejects(adapter.submit(claim),/FORBIDDEN/);await assert.rejects(adapter.lookup(claim),/FORBIDDEN/);
 assert.equal(submits,1);assert.equal(lookups,3);
});
