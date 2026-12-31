import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackRecoveryOperator} from '../src/core/maestro-fallback-recovery-operator.js';
import {openFallbackRetryStore} from '../src/core/maestro-fallback-retry-store.js';
const digest='c'.repeat(64);
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'fallback-operator-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'db');}
test('host operator recovers and reads audited proof across SQLite reopen',async t=>{
 const filename=fixture(t);
 const store=openFallbackRetryStore(filename);try{assert.equal(store.claimCycle('old'),true);}finally{store.close();}
 const opts={filename,authorizeOperator:(credential,action)=>credential==='global'&&['fallback:recover-global-cycle','fallback:inspect-global-cycle'].includes(action)?'operator':null,verifyEvidence:({owner,evidenceId})=>({owner,instanceStopped:true,workReconciled:evidenceId==='proof',digest}),clock:()=>10};
 let operator=openFallbackRecoveryOperator(opts);
 try{
  await assert.rejects(operator.inspect({credential:'project'}),/FORBIDDEN/);
  assert.deepEqual(await operator.inspect({credential:'global'}),{owner:'old'});
  await assert.rejects(operator.recover({credential:'global',owner:'old',evidenceId:'bad'}),/RECOVERY_EVIDENCE_REQUIRED/);
  assert.deepEqual(await operator.recover({credential:'global',owner:'old',evidenceId:'proof'}),{status:'recovered'});
  assert.equal(await operator.inspect({credential:'global'}),null);
 }finally{operator.close();}
 operator=openFallbackRecoveryOperator(opts);try{
  await assert.rejects(operator.receipt({credential:'project',owner:'old'}),/FORBIDDEN/);
  assert.deepEqual(await operator.receipt({credential:'global',owner:'old'}),{owner:'old',evidence:digest,actor:'operator',at:10});
  assert.equal(await operator.receipt({credential:'global',owner:'unknown'}),null);
 }finally{operator.close();}
});
test('revocation blocks global receipt and live operation prevents close',async t=>{
 const filename=fixture(t);let allow=true,release,secondCheck,calls=0;
 const gate=new Promise(r=>release=r),entered=new Promise(r=>secondCheck=r);
 const operator=openFallbackRecoveryOperator({filename,authorizeOperator:async()=>{if(++calls===2){secondCheck();await gate;}return allow?'operator':null;},verifyEvidence:()=>null});
 const running=operator.receipt({credential:'global',owner:'old'});
 await entered;
 try{assert.throws(()=>operator.close(),/OPERATOR_BUSY/);allow=false;release();await assert.rejects(running,/FORBIDDEN/);}finally{operator.close();}
 await assert.rejects(operator.inspect({credential:'global'}),/OPERATOR_CLOSED/);
});
