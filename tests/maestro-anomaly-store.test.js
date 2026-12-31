import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAnomalyStore} from '../src/core/maestro-anomaly-store.js';
test('anomaly lifecycle persists and rejects unauthorized or premature transitions',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-anomaly-')),filename=join(dir,'db');
 const options={filename,authorizeTransition:({command})=>command.actor!=='denied',verifyEvidence:({command})=>command.evidence==='verified'};
 let store=openAnomalyStore(options);
 const scope={tenantId:'t',projectId:'p'},diagnostic={...scope,runId:'r',key:'k',agent:'eclaireur',code:'UNKNOWN'},at='2026-12-31T12:00:00Z';
 try{
 let a=store.record(diagnostic,at);a=store.record(diagnostic,at);assert.equal(a.occurrences,2);
 const move=(action,role,actor=role,evidence='verified',version=a.version)=>store.transition(scope,a.id,version,{action,role,actor,evidence,at});
 assert.throws(()=>move('close','maestro'),/INVALID_ANOMALY_TRANSITION/);
 assert.throws(()=>move('diagnose','architecte','denied'),/FORBIDDEN/);
 assert.throws(()=>move('diagnose','architecte','architecte','unverified'),/INVALID_EVIDENCE/);
 assert.throws(()=>move('diagnose','architecte','architecte','verified',-1),/STALE_ANOMALY/);
 a=move('diagnose','architecte');a=move('repair','architecte');a=move('fail','eclaireur');assert.equal(a.status,'diagnosing');
 a=move('repair','architecte');a=move('pass','eclaireur');
 assert.throws(()=>move('approve','sentinelle','architecte'),/INDEPENDENCE_REQUIRED/);
 a=move('approve','sentinelle');a=move('close','maestro');assert.equal(a.status,'closed');
 store.close();store=openAnomalyStore(options);
 assert.deepEqual(store.list(scope),[a]);assert.equal(a.lifecycle.length,7);
 assert.deepEqual(store.list({...scope,tenantId:'other'}),[]);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});

test('recurrences preserve identity evidence and history across closure and retesting',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-recurrence-')),filename=join(dir,'db');
 const options={filename,authorizeTransition:()=>true,verifyEvidence:()=>true};
 let store=openAnomalyStore(options);
 const scope={tenantId:'t',projectId:'p'},diagnostic={...scope,runId:'r',key:'k',agent:'eclaireur',code:'UNKNOWN'},at='2026-12-31T12:00:00Z';
 try{
 let a=store.record(diagnostic,at);const id=a.id;
 const move=(action,role)=>{a=store.transition(scope,id,a.version,{action,role,actor:role,evidence:'verified',at});};
 move('diagnose','architecte');a=store.record(diagnostic,at);assert.equal(a.status,'diagnosing');assert.equal(a.lifecycle.length,1);
 move('repair','architecte');a=store.record(diagnostic,at);assert.equal(a.status,'open');assert.equal(a.lifecycle.at(-1).action,'recurrence');
 move('diagnose','architecte');move('repair','architecte');move('pass','eclaireur');move('approve','sentinelle');move('close','maestro');
 const previous=a;store.close();store=openAnomalyStore(options);
 a=store.record({...diagnostic,runId:'r2'},at);assert.equal(a.id,id);assert.equal(a.status,'open');assert.equal(a.occurrences,4);assert.equal(a.version,previous.version+1);
 assert.deepEqual(a.lifecycle.slice(0,-1),previous.lifecycle);assert.deepEqual(a.history.slice(0,-1),previous.history);assert.equal(a.lifecycle.at(-1).from,'closed');assert.equal(a.history.at(-1).runId,'r2');assert.deepEqual(store.list(scope),[a]);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
