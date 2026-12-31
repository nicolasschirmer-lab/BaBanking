import {defaultRegistry} from '../../src/core/maestro-registry.js';
import {reportAnomaly} from '../../src/core/anomaly-registry.js';
import {createAnomalyCircuit} from '../../src/core/maestro-anomaly-circuit.js';
import {openSqliteAnomalyStore} from '../../src/core/maestro-anomaly-sqlite.js';
export const time=Date.parse('2026-12-31T10:00:00.000Z'),scope={tenantId:'tenant',projectId:'demo',runId:'R1'},roles={maestro:'m',architecte:'a',eclaireur:'e',sentinelle:'s'};
const h=c=>c.repeat(64),sha=c=>c.repeat(40);
export const input={...scope,anomalyId:'ANO-1',baseCommit:sha('1'),suiteHash:h('a'),minPassed:2,maxAttempts:2,roles,candidate:{category:'maintainability',scopeVerified:true,projectBranchOnly:true,reversible:true,businessChange:false,sharedCore:false,securityChange:false,dataMigration:false,productionChange:false,irreversible:false,costCents:0}};
export function project(){
 const p={id:'demo',qualityRevision:0,backlog:[{ref:'REQ-1',status:'En cours',test:{status:'Échec',evidence:'baseline'}}],anomalies:[]};
 reportAnomaly(p,{id:'ANO-1',ref:'REQ-1',priority:'P1',title:'Erreur'},{at:new Date(time).toISOString(),actor:'qa'});return p;
}
export function fixture(store,{repair,replay,qualification,revoked=new Set()}={}){
 const registry=defaultRegistry();for(const k of Object.keys(roles))registry.setAvailable(k,true);
 const calls=[];
 const resolveGrant=({subjectId,tenantId,projectId,action})=>({subjectId,tenantId,projectId,actions:[action],revoked:revoked.has(subjectId),expiresAt:time+100000,level:'supervised',remainingBudgetCents:0});
 const proposal=t=>({taskKey:t.taskKey,baseCommit:t.baseCommit,commit:sha(String(t.attempt+1)),branch:t.branch,diffHash:h('d'),recoveryHash:h('e'),isolated:true,recoveryVerified:true,contractsPreserved:true,externalActions:false,correction:'Fixed'});
 const report=t=>({taskKey:t.taskKey,commit:t.proposal.commit,suiteHash:t.expectedSuiteHash,reportHash:h(String(t.attempt+3)),passed:2,failed:0,skipped:0,targetPassed:true,contractsVerified:true});
 const decision=t=>({taskKey:t.taskKey,commit:t.proposal.commit,testReportHash:t.replay.reportHash,decisionHash:h('f'),approved:true});
 const adapters={repair:async t=>{calls.push('repair');return repair?repair(t,proposal(t)):proposal(t);},replay:async t=>{calls.push('replay');return replay?replay(t,report(t)):report(t);},qualification:async t=>{calls.push('qualification');return qualification?qualification(t,decision(t)):decision(t);}};
 return {circuit:createAnomalyCircuit({store,registry,resolveGrant,adapters,clock:()=>time}),calls};
}
// Child fixture intentionally terminates before completion; SQLite receipt is already committed.
if(process.argv[2]==='--crash'){
 const store=openSqliteAnomalyStore({filename:process.argv[3]});
 const phase=process.argv[4],withReceipt=process.argv[5]==='receipt';
 const crash=(task,result)=>{
  if(withReceipt)store.recordReceipt({...scope,taskKey:task.taskKey,result});
  process.exit(91);
 };
 const f=fixture(store,{[phase]:crash});
 await f.circuit.run(scope);
 process.exit(92);
}
