import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAnomalyStore} from '../src/core/maestro-anomaly-store.js';
import {openAnomalyActionStore} from '../src/core/maestro-anomaly-action-store.js';
import {createAnomalyCoordinator} from '../src/core/maestro-anomaly-coordinator.js';
test('coordinator persists full correction cycle and never resubmits claimed work',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-coordinator-')),filename=join(dir,'db');
 const scope={tenantId:'t',projectId:'p'},at='2026-12-31T10:00:00Z';
 let anomalies=openAnomalyStore({filename}),actions=openAnomalyActionStore({filename,authorize:()=>true});
 const submissions=[];
 const agents=Object.fromEntries(['architecte','eclaireur','sentinelle','maestro'].map(agent=>[agent,{submit:async p=>submissions.push(p)}]));
 const build=()=>createAnomalyCoordinator({anomalies,actions,agents,authorize:()=>true,verify:({evidence})=>evidence.receipt.startsWith('fixture-'),verifyCompletion:()=>true});
 let coordinator=build();
 try{
 const e=anomalies.record({...scope,runId:'r',key:'k',agent:'architecte',code:'SUBMISSION_UNCERTAIN'},at);
 const sequence=[['diagnose','success','diagnosing'],['repair','success','retesting'],['retest','failure','diagnosing'],['repair','success','retesting'],['retest','success','qualifying'],['qualify','success','qualified'],['close','success','closed']];
 for(const [i,[operation,outcome,status]] of sequence.entries()){
 assert.equal((await coordinator.advance(scope,e.id)).action,'reconcile');
 const claim=submissions.at(-1);assert.equal(claim.operation,operation);
 if(i===0){actions.close();anomalies.close();anomalies=openAnomalyStore({filename});actions=openAnomalyActionStore({filename,authorize:()=>true});coordinator=build();}
 assert.equal((await coordinator.advance(scope,e.id)).action,'reconcile');
 assert.equal(submissions.length,i+1);
 const evidence={...claim,actor:claim.agent+'-fixture',receipt:'fixture-'+i,at,outcome};
 assert.equal((await coordinator.acceptEvidence(scope,e.id,{...evidence,receipt:'forged'})).reason,'UNVERIFIED_EVIDENCE');
 assert.equal((await coordinator.acceptEvidence(scope,e.id,evidence)).entry.status,status);
 }
 assert.equal((await coordinator.advance(scope,e.id)).reason,'CLOSED');
 assert.equal(submissions.length,7);
 assert.equal(actions.list(scope).filter(a=>a.state==='completed').length,7);
 assert.equal(anomalies.list(scope)[0].status,'closed');
 assert.equal((await coordinator.advance({...scope,tenantId:'other'},e.id)).reason,'ANOMALY_NOT_FOUND');
 }finally{actions.close();anomalies.close();rmSync(dir,{recursive:true,force:true});}
});

test('automatic polling completes lifecycle without manual evidence or duplicate dispatch',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-poll-')),filename=join(dir,'db'),scope={tenantId:'t',projectId:'p'},at='2026-12-31T10:00:00Z';
 const anomalies=openAnomalyStore({filename}),actions=openAnomalyActionStore({filename,authorize:()=>true});
 const submissions=[],receipts=new Map();let mode='pending',allowed=true;
 const agents=Object.fromEntries(['architecte','eclaireur','sentinelle','maestro'].map(agent=>[agent,{submit:async p=>{submissions.push(p);receipts.set(p.idempotencyKey,{...p,actor:agent+'-fixture',receipt:'fixture-'+submissions.length,at,outcome:'success'});},lookup:async p=>{if(mode==='error')throw Error('network');if(mode==='pending')return null;const e=receipts.get(p.idempotencyKey);return mode==='forged'?{...e,receipt:'forged'}:e;}}]));
 const coordinator=createAnomalyCoordinator({anomalies,actions,agents,authorize:p=>allowed||p.action!=='lookupEvidence',verify:({evidence})=>evidence.receipt.startsWith('fixture-'),verifyCompletion:()=>true});
 try{
 const e=anomalies.record({...scope,runId:'r',key:'k',agent:'architecte',code:'SUBMISSION_UNCERTAIN'},at);
 for(const [i,status] of ['diagnosing','retesting','qualifying','qualified','closed'].entries()){
 assert.equal((await coordinator.advance(scope,e.id)).action,'reconcile');
 mode='pending';assert.equal((await coordinator.advance(scope,e.id)).reason,'AWAITING_VERIFIED_EVIDENCE');
 mode='error';assert.equal((await coordinator.advance(scope,e.id)).reason,'EVIDENCE_LOOKUP_FAILED');
 allowed=false;assert.equal((await coordinator.advance(scope,e.id)).reason,'FORBIDDEN');allowed=true;
 mode='forged';assert.equal((await coordinator.advance(scope,e.id)).reason,'UNVERIFIED_EVIDENCE');
 mode='valid';assert.equal((await coordinator.advance(scope,e.id)).entry.status,status);
 assert.equal(submissions.length,i+1);
 }
 assert.equal((await coordinator.advance(scope,e.id)).reason,'CLOSED');
 assert.equal(actions.list(scope).filter(a=>a.state==='completed').length,5);
 }finally{actions.close();anomalies.close();rmSync(dir,{recursive:true,force:true});}
});
