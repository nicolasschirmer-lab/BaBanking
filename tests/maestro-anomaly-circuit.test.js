import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemoryAnomalyStore,createAnomalyCircuit} from '../src/core/maestro-anomaly-circuit.js';
import {defaultRegistry} from '../src/core/maestro-registry.js';
import {reportAnomaly,assignAnomaly,recordRequirementReplay,validateAnomalies} from '../src/core/anomaly-registry.js';
const time=Date.parse('2026-12-31T10:00:00.000Z'),meta={at:new Date(time).toISOString(),actor:'qa'};
const scope={tenantId:'tenant',projectId:'demo',runId:'R1'},roles={maestro:'m',architecte:'a',eclaireur:'e',sentinelle:'s'};
const candidate={category:'maintainability',scopeVerified:true,projectBranchOnly:true,reversible:true,businessChange:false,sharedCore:false,securityChange:false,dataMigration:false,productionChange:false,irreversible:false,costCents:0};
const h=c=>c.repeat(64),sha=c=>c.repeat(40);
function fixture({repair,replay,qualification,maxAttempts=2,owner,extra=false}={}){
 const project={id:'demo',qualityRevision:0,anomalies:[],backlog:[{ref:'REQ-1',status:'En cours',test:{status:'Échec',evidence:'baseline'}}]};
 reportAnomaly(project,{id:'ANO-1',ref:'REQ-1',priority:'P1',title:'Error'},meta);
 if(extra)reportAnomaly(project,{id:'ANO-2',ref:'REQ-1',priority:'P2',title:'Other'},meta);
 if(owner)assignAnomaly(project,'ANO-1',owner,meta);
 const store=createMemoryAnomalyStore({projects:[{tenantId:'tenant',projectId:'demo',project},{tenantId:'other',projectId:'demo',project}]});
 const registry=defaultRegistry();for(const k of Object.keys(roles))registry.setAvailable(k,true);
 const calls=[],revoked=new Set();
 const resolveGrant=({subjectId,tenantId,projectId,action})=>({subjectId,tenantId,projectId,actions:[action],revoked:revoked.has(subjectId),expiresAt:time+100000,level:'supervised',remainingBudgetCents:0});
 const proposal=t=>({taskKey:t.taskKey,baseCommit:t.baseCommit,commit:sha(String(t.attempt+1)),branch:t.branch,diffHash:h('d'),recoveryHash:h('e'),isolated:true,recoveryVerified:true,contractsPreserved:true,externalActions:false,correction:'Fixed'});
 const report=t=>({taskKey:t.taskKey,commit:t.proposal.commit,suiteHash:t.expectedSuiteHash,reportHash:h(String(t.attempt+3)),passed:2,failed:0,skipped:0,targetPassed:true,contractsVerified:true});
 const decision=t=>({taskKey:t.taskKey,commit:t.proposal.commit,testReportHash:t.replay.reportHash,decisionHash:h('f'),approved:true});
 const adapters={repair:async t=>{calls.push('repair');return repair?repair(t,proposal(t)):proposal(t);},replay:async t=>{calls.push('replay');return replay?replay(t,report(t)):report(t);},qualification:async t=>{calls.push('qualification');return qualification?qualification(t,decision(t)):decision(t);}};
 const circuit=createAnomalyCircuit({store,registry,resolveGrant,adapters,clock:()=>time});
 const input={...scope,anomalyId:'ANO-1',baseCommit:sha('1'),suiteHash:h('a'),minPassed:2,maxAttempts,candidate,roles};
 const start=()=>circuit.start(input),projectNow=()=>store.read(scope).project,run=()=>circuit.run(scope),step=()=>circuit.step(scope);
 return {store,registry,circuit,input,start,run,step,calls,revoked,projectNow};
}
test('complete circuit: real registry history, independent closure, no delivery mutation',async()=>{
 const f=fixture();await f.start();const r=await f.run();
 assert.equal(r.state,'closed');assert.equal(r.productionAuthorized,false);assert.equal(r.decision.qualifier,'s');
 assert.deepEqual(f.calls,['repair','replay','qualification']);assert.equal(f.projectNow().backlog[0].status,'En cours');
 assert.equal(f.projectNow().anomalies[0].status,'Clôturée');validateAnomalies(f.projectNow());
 assert.deepEqual(f.projectNow().anomalies[0].tracking.events.map(e=>e.action),['declared','assigned','corrected','closed']);
 assert.equal(f.store.read({...scope,tenantId:'other'}).project.anomalies[0].status,'Ouverte');
 await f.run();assert.equal(f.calls.length,3);
});
test('failed replay reopens then retries, retains evidence of both attempts',async()=>{
 const f=fixture({replay:(t,p)=>t.attempt===1?{...p,failed:1,targetPassed:false}:p});
 await f.start();const r=await f.run();assert.equal(r.state,'closed');assert.equal(r.attempts,2);assert.equal(r.attemptRecords.length,2);
 assert.ok(f.projectNow().anomalies[0].tracking.events.some(e=>e.action==='reopened'));
});
test('retry budget exhausted without qualification',async()=>{
 const f=fixture({maxAttempts:2,replay:(t,p)=>({...p,failed:1})});await f.start();const r=await f.run();
 assert.equal(r.state,'blocked');assert.equal(r.attempts,2);assert.equal(f.projectNow().anomalies[0].status,'Ouverte');
 assert.deepEqual(f.calls,['repair','replay','repair','replay']);
});
test('Sentinelle NO GO leaves anomaly awaiting replay',async()=>{
 const f=fixture({qualification:(t,p)=>({...p,approved:false})});await f.start();assert.equal((await f.run()).state,'rejected');assert.equal(f.projectNow().anomalies[0].status,'À rejouer');
});
test('missing role, wrong or revoked grant blocks before external dispatch',async()=>{
 const f=fixture();await f.start();f.revoked.add('a');assert.equal((await f.run()).state,'blocked');assert.deepEqual(f.calls,[]);
 const g=fixture();g.registry.setAvailable('maestro',false);await assert.rejects(g.start(),/UNAVAILABLE/);
});
test('grant revoked during adapter: refuse result without recording correction',async()=>{
 let f;f=fixture({repair:(t,p)=>{f.revoked.add('a');return p;}});await f.start();assert.equal((await f.run()).state,'blocked');assert.equal(f.projectNow().anomalies[0].status,'Ouverte');
});
test('distinct subjects required, risky candidate denied',async()=>{
 const f=fixture();await assert.rejects(f.circuit.start({...f.input,roles:{...roles,sentinelle:'a'}}),/INVALID_RUN/);
 await assert.rejects(f.circuit.start({...f.input,candidate:{...candidate,businessChange:true}}),/RISK/);assert.equal(f.store.read(scope).runs.length,0);
});
test('duplicate run and competing requirement treatment rejected',async()=>{
 const f=fixture({extra:true});await f.start();await assert.rejects(f.start(),/DUPLICATE/);await assert.rejects(f.circuit.start({...f.input,runId:'R2',anomalyId:'ANO-2'}),/REQUIREMENT_BUSY/);
});
test('assignment cannot steal an anomaly from another agent',async()=>{
 const f=fixture({owner:'regula'});await assert.rejects(f.start(),/ANOMALY_UNAVAILABLE/);
});
test('foreign branch or mismatched task proof refused',async()=>{
 const f=fixture({repair:(t,p)=>({...p,branch:'main'})});await f.start();assert.equal((await f.run()).state,'blocked');assert.equal(f.projectNow().anomalies[0].status,'Ouverte');
 const g=fixture({replay:(t,p)=>({...p,taskKey:'wrong'})});await g.start();assert.equal((await g.run()).state,'blocked');assert.equal(g.projectNow().anomalies[0].status,'À rejouer');
});
test('suite hash mismatch and report mismatch prevent closure',async()=>{
 const f=fixture({replay:(t,p)=>({...p,suiteHash:h('b')})});await f.start();assert.equal((await f.run()).state,'blocked');
 const g=fixture({qualification:(t,p)=>({...p,testReportHash:h('b')})});await g.start();assert.equal((await g.run()).state,'blocked');assert.equal(g.projectNow().anomalies[0].status,'À rejouer');
});
test('skipped or insufficient tests block without approval',async()=>{
 for(const patch of [{skipped:1},{passed:1}]){const f=fixture({replay:(t,p)=>({...p,...patch})});await f.start();assert.equal((await f.run()).state,'blocked');assert.equal(f.projectNow().backlog[0].test.status,'Bloqué');assert.equal(f.projectNow().anomalies[0].status,'Ouverte');assert.equal(f.calls.length,2);}
});
test('newer test evidence invalidates qualification',async()=>{
 const f=fixture();await f.start();await f.step();await f.step();
 const r=f.store.read(scope);recordRequirementReplay(r.project,'ANO-1',{status:'Réussi',evidence:'newer'},meta);
 f.store.compareAndSwap({...scope,expectedVersion:r.version,project:r.project,runs:r.runs});
 assert.equal((await f.run()).state,'blocked');assert.equal(f.projectNow().anomalies[0].status,'À rejouer');assert.equal(f.calls.length,2);
});
test('simultaneous steps dispatch at most one adapter',async()=>{
 let release,entered;const pending=new Promise(r=>release=r),ready=new Promise(r=>entered=r);
 const f=fixture({repair:async(t,p)=>{entered();await pending;return p;}});await f.start();
 const one=f.step();await ready;assert.equal((await f.step()).state,'inflight');release();await one;assert.deepEqual(f.calls,['repair']);
});
test('concurrent write after claim does not overwrite project or retry adapter',async()=>{
 let f;f=fixture({repair:(t,p)=>{const r=f.store.read(scope);f.store.compareAndSwap({...scope,expectedVersion:r.version,project:r.project,runs:r.runs});return p;}});
 await f.start();await assert.rejects(f.step(),/STALE_RECORD/);assert.equal((await f.step()).state,'inflight');assert.deepEqual(f.calls,['repair']);
});
test('adapter exception leaves evidence untouched and the run blocked',async()=>{
 const f=fixture({repair:()=>{throw Error('adapter failed');}});await f.start();assert.equal((await f.run()).state,'blocked');assert.equal(f.projectNow().anomalies[0].status,'Ouverte');assert.equal(f.calls.length,1);
});
