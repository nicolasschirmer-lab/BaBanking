import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
import {createMaestroOrchestrator} from '../src/core/maestro-orchestrator.js';
test('orchestrator retry is scoped, explicitly authorized and never dispatches itself',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-orch-retry-')),store=openTaskStore({filename:join(dir,'db')});
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 let allow=false;
 const engine=createMaestroOrchestrator({store,authorize:async q=>q.tenantId==='t'&&(q.action==='retry'||(q.action==='authorize_retry'&&allow&&q.actor==='operator')),token:'fixture',repository:'owner/repo',ref:'feature/maestro',fetchImpl:()=>assert.fail('retry authorization must not dispatch')});
 try{
 store.register(s);store.bindCommit(s,'a'.repeat(40));store.claim(s,0);store.record(s,1,{...s,action:'request_retry',receipt:'fixture'});
 const request={actor:'operator',expectedVersion:2};
 await assert.rejects(engine.authorizeRetry(s,request),/FORBIDDEN/);
 allow=true;
 await assert.rejects(engine.authorizeRetry({...s,tenantId:'other'},request),/FORBIDDEN/);
 await assert.rejects(engine.authorizeRetry({...s,agent:'sentinelle'},request),/INVALID_TASK/);
 await assert.rejects(engine.authorizeRetry(s,{...request,expectedVersion:1}),/STALE_RETRY/);
 const result=await engine.authorizeRetry(s,request);assert.equal(result.state,'pending');
 await assert.rejects(engine.authorizeRetry(s,request),/STALE_RETRY/);
 assert.equal(store.history(s).at(-1).decision.actor,'operator');
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
