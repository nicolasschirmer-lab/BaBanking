import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAnomalyActionStore} from '../src/core/maestro-anomaly-action-store.js';
import {openAnomalyStore} from '../src/core/maestro-anomaly-store.js';
test('anomaly action reservations survive restart and reject duplicate claims',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-actions-')),filename=join(dir,'db');
 const anomalies=openAnomalyStore({filename,authorizeTransition:()=>true,verifyEvidence:()=>true});
 const d={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte',code:'SUBMISSION_UNCERTAIN'},at='2026-12-31T10:00:00Z';
 const e=anomalies.record(d,at);
 let a=openAnomalyActionStore({filename,authorize:()=>true});
 const b=openAnomalyActionStore({filename,authorize:()=>true}),denied=openAnomalyActionStore({filename});
 try{
 assert.equal(denied.reserve(e).reason,'FORBIDDEN');assert.equal(a.list(e).length,0);
 assert.equal(a.reserve(e).action,'reserved');assert.equal(b.reserve(e).reason,'ALREADY_RESERVED');
 assert.equal(a.reserve({...e,status:'closed'}).action,'skip');
 assert.equal(b.reserve({...e,tenantId:'other'}).reason,'ANOMALY_NOT_FOUND');
 assert.equal(b.reserve(anomalies.record({...d,tenantId:'other'},at)).action,'reserved');
 assert.equal(b.reserve(anomalies.record({...d,projectId:'other'},at)).action,'reserved');
 a.close();a=openAnomalyActionStore({filename,authorize:()=>true});
 assert.equal(a.reserve(e).reason,'ALREADY_RESERVED');
 assert.equal(a.list(e).length,1);assert.equal(a.list(e)[0].agent,'architecte');
 const next=anomalies.transition(e,e.id,0,{action:'diagnose',actor:'architecte-1',role:'architecte',evidence:'fixture',at});
 assert.equal(a.reserve(e).reason,'STALE_ANOMALY');
 assert.equal(a.reserve({...next,version:2}).reason,'STALE_ANOMALY');
 assert.equal(a.reserve(next).action,'reserved');
 assert.equal(a.list(e).length,2);
 }finally{anomalies.close();denied.close();b.close();a.close();rmSync(dir,{recursive:true,force:true});}
});

test('claim is exclusive, authorized and checks current persisted anomaly',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-claim-')),filename=join(dir,'db');
 const anomalies=openAnomalyStore({filename,authorizeTransition:()=>true,verifyEvidence:()=>true});
 let allow=true;
 const a=openAnomalyActionStore({filename,authorize:()=>allow}),b=openAnomalyActionStore({filename,authorize:()=>true});
 try{
 const at='2026-12-31T10:00:00Z',e=anomalies.record({tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte',code:'SUBMISSION_UNCERTAIN'},at);
 const p=a.reserve(e);assert.equal(p.action,'reserved');
 allow=false;assert.equal(a.claim(p).reason,'FORBIDDEN');allow=true;
 assert.equal(a.claim({...p,agent:'sentinelle'}).reason,'STALE_ANOMALY');
 assert.equal(a.claim(p).action,'claimed');assert.equal(b.claim(p).reason,'NOT_RESERVED');
 assert.equal(b.list(e)[0].state,'claimed');
 anomalies.transition(e,e.id,0,{action:'diagnose',actor:'a',role:'architecte',evidence:'fixture',at});
 assert.equal(b.claim(p).reason,'STALE_ANOMALY');
 }finally{b.close();a.close();anomalies.close();rmSync(dir,{recursive:true,force:true});}
});

test('completion atomically persists lifecycle and consumes claimed action',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-complete-')),filename=join(dir,'db');
 const anomalies=openAnomalyStore({filename});
 let allowed=true;
 const a=openAnomalyActionStore({filename,authorize:()=>allowed});
 try{
 const at='2026-12-31T10:00:00Z',e=anomalies.record({tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte',code:'SUBMISSION_UNCERTAIN'},at);
 const p=a.reserve(e),decision={action:'transition',scope:{tenantId:'t',projectId:'p'},id:e.id,expectedVersion:0,command:{action:'diagnose',actor:'a',role:'architecte',evidence:'receipt-1',at}};
 const verifyEvidence=()=>true;
 assert.throws(()=>a.complete(p,decision,{verifyEvidence}),/NOT_CLAIMED/);
 const claim=a.claim(p);
 assert.throws(()=>a.complete(claim,decision),/INVALID_EVIDENCE/);
 allowed=false;assert.throws(()=>a.complete(claim,decision,{verifyEvidence}),/FORBIDDEN/);allowed=true;
 assert.equal(anomalies.list(e)[0].version,0);assert.equal(a.list(e)[0].state,'claimed');
 const next=a.complete(claim,decision,{verifyEvidence});
 assert.equal(next.status,'diagnosing');assert.equal(next.version,1);assert.deepEqual(anomalies.list(e)[0],next);assert.equal(a.list(e)[0].state,'completed');
 assert.throws(()=>a.complete(claim,decision,{verifyEvidence}),/STALE_ANOMALY/);
 const second=a.claim(a.reserve(next)),repair={...decision,expectedVersion:1,command:{...decision.command,action:'repair'}};
 assert.throws(()=>a.complete(second,repair,{verifyEvidence}),/EVIDENCE_REUSED/);
 assert.equal(anomalies.list(e)[0].version,1);assert.equal(a.list(e)[1].state,'claimed');
 assert.equal(a.complete(second,{...repair,command:{...repair.command,evidence:'receipt-2'}},{verifyEvidence}).status,'retesting');
 }finally{a.close();anomalies.close();rmSync(dir,{recursive:true,force:true});}
});
