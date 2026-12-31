import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDispatcher} from '../src/core/maestro-dispatch.js';
test('uncertain submission remains claimed and cannot be blindly repeated',async()=>{
 const scope={tenantId:'t',projectId:'p',runId:'r',key:'k'};
 let task={...scope,agent:'architecte',state:'pending',version:0},calls=0;
 const dispatcher=createDispatcher({store:{read:async()=>({...task})},manager:{advance:async()=>{task={...task,state:'running',version:1};return {action:'claimed'};}},authorize:async()=>true,transports:{architecte:{submit:async request=>{calls++;assert.equal(task.state,'running');assert.equal(request.idempotencyKey,JSON.stringify(['t','p','r','k']));throw Error('timeout');}}}});
 assert.equal((await dispatcher.dispatch(scope)).reason,'SUBMISSION_UNCERTAIN');
 assert.equal((await dispatcher.dispatch(scope)).reason,'NOT_PENDING');
 assert.equal(calls,1);
});

test('mutated input scope cannot cause dispatch to another tenant',async t=>{
 const {mkdtempSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const {openTaskStore}=await import('../src/core/maestro-task-store.js');
 const dir=mkdtempSync(join(tmpdir(),'maestro-dispatch-scope-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const original={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'},scope={...original},other={...original,tenantId:'other'},store=openTaskStore({filename:join(dir,'db')});
 const calls=[];
 try{
  store.register(original);store.register(other);
  const dispatcher=createDispatcher({store,manager:{advance:async s=>{assert.equal(store.claim(s,0),true);return {action:'claimed'};}},authorize:async()=>{scope.tenantId='other';return true;},transports:{architecte:{submit:async r=>calls.push(r)}}});
  assert.equal((await dispatcher.dispatch(scope)).reason,'SUBMISSION_ATTEMPTED');
  assert.equal(calls.length,1);assert.equal(calls[0].tenantId,'t');
  assert.equal(store.read(original).state,'running');assert.equal(store.read(other).state,'pending');
 }finally{store.close();}
});

test('claim superseded during final authorization never submits to transport',async t=>{
 const {mkdtempSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const {openTaskStore}=await import('../src/core/maestro-task-store.js');
 const dir=mkdtempSync(join(tmpdir(),'maestro-dispatch-claim-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const scope={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'},store=openTaskStore({filename:join(dir,'db')});
 let checks=0,calls=0;
 try{
  store.register(scope);
  const dispatcher=createDispatcher({store,manager:{advance:async s=>{assert.equal(store.claim(s,0),true);return {action:'claimed'};}},authorize:async()=>{if(++checks===2)store.record(scope,1,{...scope,action:'confirm',receipt:'already-confirmed'});return true;},transports:{architecte:{submit:async()=>{calls++;}}}});
  assert.deepEqual(await dispatcher.dispatch(scope),{action:'reconcile',reason:'CLAIM_NOT_CURRENT'});
  assert.equal(calls,0);assert.equal(store.read(scope).state,'completed');
 }finally{store.close();}
});
