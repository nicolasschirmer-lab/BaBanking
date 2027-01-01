import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
import {openAnomalyStore} from '../src/core/maestro-anomaly-store.js';
import {createMaestroOrchestrator} from '../src/core/maestro-orchestrator.js';
test('legacy blocked task reports deduplicated anomaly without dispatch',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-legacy-')),filename=join(dir,'db');
 const tasks=openTaskStore({filename}),anomalies=openAnomalyStore({filename});
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 try{
 tasks.register(s);tasks.bindCommit(s,'a'.repeat(40));tasks.claim(s,0);
 const store={...tasks,currentAttempt:()=>null};
 let fail=false;
 const engine=createMaestroOrchestrator({store,authorize:()=>true,token:'fixture',repository:'owner/repo',ref:'feature/maestro',fetchImpl:()=>assert.fail('no network'),onDiagnostic:d=>{if(fail)throw Error('fixture');return anomalies.record(d,new Date().toISOString());}});
 for(let i=0;i<2;i++)assert.equal((await engine.advance(s)).reason,'LEGACY_ATTEMPT_UNVERIFIED');
 const entries=anomalies.list(s);assert.equal(entries.length,1);assert.equal(entries[0].occurrences,2);assert.equal(entries[0].code,'LEGACY_ATTEMPT_UNVERIFIED');
 assert.deepEqual(anomalies.list({...s,tenantId:'other'}),[]);
 fail=true;assert.equal((await engine.advance(s)).diagnosticRecorded,false);
 assert.equal(tasks.read(s).state,'running');assert.equal(tasks.read(s).version,1);
 }finally{anomalies.close();tasks.close();rmSync(dir,{recursive:true,force:true});}
});
