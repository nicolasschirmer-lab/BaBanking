import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackRetryStore} from '../src/core/maestro-fallback-retry-store.js';
import {createFallbackCycleRecovery} from '../src/core/maestro-fallback-cycle-recovery.js';
test('recovery requires global authorization and reconciled stopped instance',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'cycle-recovery-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const filename=join(dir,'db');let store=openFallbackRetryStore(filename);assert.equal(store.claimCycle('old'),true);store.close();store=openFallbackRetryStore(filename);
 let allowed=false,stopped=false,reconciled=false,revoke=false,checks=0;
 const recover=createFallbackCycleRecovery({store,authorizeOperator:()=>allowed&&(!revoke||++checks===1)?'operator':null,verifyEvidence:()=>({owner:'old',instanceStopped:stopped,workReconciled:reconciled,digest:'a'.repeat(64)}),clock:()=>10});
 const args={credential:'test',owner:'old',evidenceId:'proof'};
 try{await assert.rejects(recover(args),/FORBIDDEN/);allowed=true;await assert.rejects(recover(args),/RECOVERY_EVIDENCE_REQUIRED/);stopped=true;await assert.rejects(recover(args),/RECOVERY_EVIDENCE_REQUIRED/);reconciled=true;revoke=true;await assert.rejects(recover(args),/FORBIDDEN/);assert.deepEqual(store.inspectCycle(),{owner:'old'});revoke=false;assert.deepEqual(await recover(args),{status:'recovered'});assert.equal(store.inspectCycle(),null);assert.equal(store.claimCycle('new'),true);assert.deepEqual(await recover(args),{status:'claim-changed'});assert.deepEqual(store.inspectCycle(),{owner:'new'});}finally{store.close();}
});

test('recovery commits the digest validated before asynchronous reauthorization',async()=>{
 const accepted='a'.repeat(64),changed='b'.repeat(64);
 const proof={owner:'old',instanceStopped:true,workReconciled:true,digest:accepted};
 let calls=0,record;
 const store={inspectCycle:()=>({owner:'old'}),recoverCycle:args=>{record=args;return true;}};
 const recover=createFallbackCycleRecovery({store,authorizeOperator:async()=>{if(++calls===2)proof.digest=changed;return 'operator';},verifyEvidence:()=>proof,clock:()=>10});
 assert.deepEqual(await recover({credential:'test',owner:'old',evidenceId:'proof'}),{status:'recovered'});
 assert.equal(record.evidence,accepted);
});

test('missing owner or evidence identifier never invokes evidence provider or releases claim',async()=>{
 let verified=0,released=0;
 const store={inspectCycle:()=>({owner:'old'}),recoverCycle:()=>{released++;return true;}};
 const recover=createFallbackCycleRecovery({store,authorizeOperator:()=> 'operator',verifyEvidence:()=>{verified++;return null;}});
 for(const args of [{owner:undefined,evidenceId:'proof'},{owner:'old',evidenceId:''},{owner:'old',evidenceId:null}]){
  await assert.rejects(recover({credential:'test',...args}),/INVALID_RECOVERY_REQUEST/);
 }
 assert.equal(verified,0);assert.equal(released,0);
});
