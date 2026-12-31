import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
test('retry requires current non-execution decision and explicit authorization',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-retry-')),filename=join(dir,'db');
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 const a=openTaskStore({filename}),b=openTaskStore({filename});
 try{
 a.register(s);a.bindCommit(s,'a'.repeat(40));a.claim(s,0);
 a.record(s,1,{action:'block'});
 const allow={actor:'operator',authorize:()=>true};
 assert.throws(()=>a.authorizeRetry(s,2,allow),/RETRY_EVIDENCE_REQUIRED/);
 a.record(s,2,{...s,action:'request_retry',receipt:'verified-fixture'});
 assert.throws(()=>a.authorizeRetry(s,3,{actor:'operator',authorize:()=>false}),/FORBIDDEN/);
 assert.throws(()=>a.authorizeRetry({...s,tenantId:'other'},3,allow),/STALE_RETRY/);
 const pending=a.authorizeRetry(s,3,allow);
 assert.equal(pending.state,'pending');assert.equal(pending.version,4);assert.equal(pending.receipt,null);
 assert.throws(()=>b.authorizeRetry(s,3,allow),/STALE_RETRY/);
 assert.equal(b.claim(s,4),true);assert.equal(a.claim(s,4),false);
 assert.equal(a.expectedCommit(s),'a'.repeat(40));
 assert.deepEqual(a.history(s)[4].decision,{action:'authorize_retry',actor:'operator',receipt:'verified-fixture'});
 }finally{b.close();a.close();rmSync(dir,{recursive:true,force:true});}
});
