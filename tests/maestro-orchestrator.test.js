import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
import {createMaestroOrchestrator} from '../src/core/maestro-orchestrator.js';
test('orchestrator enforces permissions, immutable commit and distinct quality verdict',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-orch-'));
 const store=openTaskStore({filename:join(dir,'db')});
 const scope={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'},commit='a'.repeat(40);
 let permitted=true,calls=0;
 try{
  const orch=createMaestroOrchestrator({store,authorize:()=>permitted,token:'fixture',repository:'owner/repo',ref:'feature/test',fetchImpl:async()=>{calls++;return {status:204};}});
  permitted=false;await assert.rejects(orch.prepare(scope,commit),/FORBIDDEN/);assert.equal(store.read(scope),null);
  permitted=true;await orch.prepare(scope,commit);await orch.prepare(scope,commit);
  await assert.rejects(orch.prepare(scope,'b'.repeat(40)),/COMMIT_CONFLICT/);
  assert.equal((await orch.status(scope)).quality,'UNDETERMINED');
  assert.equal((await orch.advance(scope)).reason,'SUBMISSION_ATTEMPTED');assert.equal(calls,1);
  // Inject a durable verified-decision fixture, not a live GitHub receipt.
  store.record(scope,1,{...scope,action:'confirm',receipt:'fixture',controlResult:'failure'});
  assert.equal((await orch.status(scope)).quality,'NO_GO');
  assert.equal((await orch.advance(scope)).action,'skip');assert.equal(calls,1);
  permitted=false;await assert.rejects(orch.status(scope),/FORBIDDEN/);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
