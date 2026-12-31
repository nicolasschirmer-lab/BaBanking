import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemoryAnomalyStore} from '../src/core/maestro-anomaly-circuit.js';
import {createDurableSecuredCircuit} from '../src/core/maestro-durable-secured-circuit.js';
test('remote secured circuit refuses volatile store before agent configuration',()=>{assert.throws(()=>createDurableSecuredCircuit({store:createMemoryAnomalyStore()}),/DURABLE_STORE_REQUIRED/);});
test('remote secured circuit refuses incomplete receipt store',()=>{assert.throws(()=>createDurableSecuredCircuit({store:{recordReceipt(){}}}),/DURABLE_STORE_REQUIRED/);});

import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {generateKeyPairSync} from 'node:crypto';
import {defaultRegistry} from '../src/core/maestro-registry.js';
import {openSqliteAnomalyStore} from '../src/core/maestro-anomaly-sqlite.js';
import {createTaskReceiptSigner} from '../src/core/maestro-task-receipt-signature.js';
import {project,scope,input,time,roles} from './fixtures/anomaly-recovery.mjs';
test('secured remote repair persists in SQLite and reopening does not repeat repair',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'mae-secured-')),filename=join(dir,'private.sqlite3'),handles=[];
 t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
 const open=()=>{const s=openSqliteAnomalyStore({filename});handles.push(s);return s;};
 const store=open();store.register({...scope,project:project()});
 const agents={},signers={};for(const role of ['architecte','eclaireur','sentinelle']){const k=generateKeyPairSync('ed25519');agents[role]={url:'https://'+role+'.example/tasks',token:'test-'+role,publicKey:k.publicKey.export({type:'spki',format:'pem'})};signers[role]=createTaskReceiptSigner({role,privateKey:k.privateKey.export({type:'pkcs8',format:'pem'})});}
 const registry=defaultRegistry();for(const role of Object.keys(roles))registry.setAvailable(role,true);
 const calls=[];const config={agents,registry,authorize:()=>true,clock:()=>time,resolveGrant:({subjectId,tenantId,projectId,action})=>({subjectId,tenantId,projectId,actions:[action],revoked:false,expiresAt:time+100000,level:'supervised',remainingBudgetCents:0}),fetchImpl:async(url,opts)=>{
 const task=JSON.parse(opts.body);const role=Object.keys(agents).find(k=>agents[k].url===url);calls.push(role);const {tenantId,projectId,runId,taskKey,subjectId}=task;
 if(role==='architecte')return Response.json(signers[role]({tenantId,projectId,runId,taskKey,subjectId,role,phase:'repair',result:{taskKey,baseCommit:task.baseCommit,commit:'2'.repeat(40),branch:task.branch,diffHash:'d'.repeat(64),recoveryHash:'e'.repeat(64),isolated:true,recoveryVerified:true,contractsPreserved:true,externalActions:false,correction:'Fixed'}}));
 throw Error('simulated unavailable agent');
 }};
 const c=createDurableSecuredCircuit({...config,store});await c.start(input);assert.equal((await c.step(scope)).state,'replay');assert.equal(store.verify().receipts,1);store.close();
 const reopened=open(),next=createDurableSecuredCircuit({...config,store:reopened});assert.equal((await next.step(scope)).state,'inflight');assert.equal((await next.resume(scope)).state,'inflight');assert.deepEqual(calls,['architecte','eclaireur']);assert.equal(reopened.verify().receipts,1);
});
