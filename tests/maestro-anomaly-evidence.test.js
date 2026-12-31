import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reconcileAnomalyEvidence} from '../src/core/maestro-anomaly-evidence.js';
const base={tenantId:'t',projectId:'p',anomalyId:'a',expectedVersion:2,idempotencyKey:'fixture'};
const proof={actor:'agent-1',receipt:'verified-fixture',at:'2026-12-31T10:00:00Z'};
test('verified outcomes map to the authorized lifecycle transitions',async()=>{
 for(const [operation,agent,outcome,action] of [['diagnose','architecte','success','diagnose'],['repair','architecte','success','repair'],['retest','eclaireur','success','pass'],['retest','eclaireur','failure','fail'],['qualify','sentinelle','success','approve'],['qualify','sentinelle','failure','reject'],['close','maestro','success','close']]){
 const claim={...base,operation,agent,action:'claimed'},evidence={...base,operation,agent,outcome,...proof};
 const r=await reconcileAnomalyEvidence({claim,evidence,verify:()=>true});
 assert.equal(r.action,'transition');assert.equal(r.command.action,action);assert.equal(r.command.role,agent);assert.equal(r.expectedVersion,2);
 }
});
test('foreign, stale, malformed and unverified evidence cannot transition',async()=>{
 const claim={...base,operation:'retest',agent:'eclaireur',action:'claimed'},evidence={...base,operation:'retest',agent:'eclaireur',outcome:'success',...proof};
 for(const k of ['tenantId','projectId','anomalyId','expectedVersion','operation','agent','idempotencyKey']){
 const r=await reconcileAnomalyEvidence({claim,evidence:{...evidence,[k]:'forged'},verify:()=>true});assert.equal(r.reason,'EVIDENCE_SCOPE_MISMATCH');
 }
 for(const change of [{receipt:''},{actor:''},{at:'invalid'},{outcome:'unknown'}])assert.equal((await reconcileAnomalyEvidence({claim,evidence:{...evidence,...change},verify:()=>true})).reason,'INVALID_EVIDENCE');
 for(const verify of [()=>false,()=>{throw Error('private');},async()=>false])assert.equal((await reconcileAnomalyEvidence({claim,evidence,verify})).reason,'UNVERIFIED_EVIDENCE');
 assert.equal((await reconcileAnomalyEvidence({claim:{...claim,action:'reserved'},evidence,verify:()=>true})).reason,'INVALID_CLAIM');
});
