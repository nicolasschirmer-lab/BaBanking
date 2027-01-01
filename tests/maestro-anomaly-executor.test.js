import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyExecutor} from '../src/core/maestro-anomaly-executor.js';
test('executor submits once and awaits evidence, never blindly retries',async()=>{
 const plan={agent:'architecte',idempotencyKey:'fixture'};
 let claimed=false,calls=0;
 const store={claim:p=>claimed?{action:'block',reason:'NOT_RESERVED'}:(claimed=true,{...p,action:'claimed'})};
 const executor=createAnomalyExecutor({store,authorize:()=>true,agents:{architecte:{submit:async p=>{calls++;assert.ok(Object.isFrozen(p));}}}});
 assert.equal((await executor.execute(plan)).reason,'AWAITING_VERIFIED_EVIDENCE');
 assert.equal((await executor.execute(plan)).reason,'NOT_RESERVED');assert.equal(calls,1);
});
test('executor fails closed on missing agents, revoked authorization and network failure',async()=>{
 const plan={agent:'architecte',idempotencyKey:'fixture'};
 let calls=0,claims=0;
 const store={claim:p=>{claims++;return {...p,action:'claimed'};}};
 const agents={architecte:{submit:async()=>{calls++;throw Error('private fixture');}}};
 assert.equal((await createAnomalyExecutor({store,agents}).execute(plan)).reason,'FORBIDDEN');
 assert.equal((await createAnomalyExecutor({store,agents,authorize:()=>true}).execute({agent:'sentinelle'})).reason,'AGENT_UNAVAILABLE');
 assert.equal(claims,0);
 const revoked=createAnomalyExecutor({store,agents,authorize:p=>p.action!=='claimed'});
 assert.equal((await revoked.execute(plan)).reason,'AUTHORIZATION_CHANGED');assert.equal(calls,0);
 const result=await createAnomalyExecutor({store,agents,authorize:()=>true}).execute(plan);
 assert.equal(result.reason,'SUBMISSION_UNCERTAIN');assert.equal(result.action,'reconcile');assert.equal(calls,1);
 assert.ok(!JSON.stringify(result).includes('private fixture'));
});
