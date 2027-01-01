import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
test('attempt history retains separate receipts and tenant isolation after restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-attempts-')),filename=join(dir,'db');
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 let store=openTaskStore({filename});
 try{
 store.register(s);store.bindCommit(s,'a'.repeat(40));assert.deepEqual(store.listAttempts(s),[]);
 assert.equal(store.claim(s,0),true);assert.equal(store.claim(s,0),false);
 store.record(s,1,{...s,action:'request_retry',receipt:'nonexecution-fixture'});
 store.authorizeRetry(s,2,{actor:'operator',authorize:()=>true});
 assert.equal(store.claim(s,3),true);
 store.record(s,4,{...s,action:'confirm',receipt:'completion-fixture',controlResult:'success'});
 store.close();store=openTaskStore({filename});
 const attempts=store.listAttempts(s);
 assert.deepEqual(attempts.map(({attempt,state,receipt})=>({attempt,state,receipt})),[{attempt:1,state:'request_retry',receipt:'nonexecution-fixture'},{attempt:4,state:'confirm',receipt:'completion-fixture'}]);
 assert.ok(attempts.every(a=>Number.isFinite(Date.parse(a.claimedAt))));
 assert.deepEqual(store.listAttempts({...s,tenantId:'other'}),[]);
 assert.deepEqual(store.listAttempts({...s,projectId:'other'}),[]);
 assert.equal(store.history(s).filter(x=>x.decision.action==='authorize_retry').length,1);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
