import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTaskManager} from '../src/core/maestro-task-manager.js';
test('manager routes scoped tasks without dispatching',async()=>{
 const scope={tenantId:'t',projectId:'p',runId:'r',key:'k'};
 let task={...scope,agent:'architecte',state:'pending',version:0},allowed=true,claim=true,recorded;
 const manager=createTaskManager({store:{read:async()=>task,claim:async()=>claim,record:async(s,v,r)=>{recorded=r;}},authorize:async()=>allowed,adapters:{architecte:{lookup:async()=>({...scope,receipt:'proof',outcome:'completed'}),verify:async()=>true}}});
 assert.equal((await manager.advance(scope)).action,'claimed');
 claim=false;
 assert.equal((await manager.advance(scope)).reason,'STALE_CLAIM');
 allowed=false;
 assert.equal((await manager.advance(scope)).reason,'FORBIDDEN');
 allowed=true;task={...task,state:'running'};
 assert.equal((await manager.advance(scope)).action,'confirm');
 assert.equal(recorded.receipt,'proof');
 await assert.rejects(manager.advance({...scope,tenantId:'other'}),/INVALID_SCOPE/);
 task={...task,agent:'sentinelle'};
 assert.equal((await manager.advance(scope)).reason,'ADAPTER_UNAVAILABLE');
});

test('revocation during verified reconciliation preserves durable running state',async t=>{
 const {mkdtempSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const {openTaskStore}=await import('../src/core/maestro-task-store.js');
 const dir=mkdtempSync(join(tmpdir(),'maestro-revocation-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const scope={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'},store=openTaskStore({filename:join(dir,'db')});
 let allowed=true;
 try{
  store.register(scope);store.claim(scope,0);
  const old=store.read(scope),history=store.history(scope);
  const manager=createTaskManager({store,authorize:()=>allowed,adapters:{architecte:{lookup:async s=>({...s,receipt:'proof',outcome:'completed'}),verify:async()=>{allowed=false;return true;}}}});
  assert.deepEqual(await manager.advance(scope),{action:'block',reason:'PERMISSION_CHANGED'});
  assert.deepEqual(store.read(scope),old);assert.deepEqual(store.history(scope),history);assert.equal(store.claim(scope,0),false);
 }finally{store.close();}
});

test('mutable caller scope cannot redirect persisted decision to another tenant',async t=>{
 const {mkdtempSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const {openTaskStore}=await import('../src/core/maestro-task-store.js');
 const dir=mkdtempSync(join(tmpdir(),'maestro-scope-snapshot-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const original={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'},scope={...original},other={...original,tenantId:'other'},store=openTaskStore({filename:join(dir,'db')});
 try{
  store.register(original);store.claim(original,0);store.register(other);store.claim(other,0);
  const manager=createTaskManager({store,authorize:()=>true,adapters:{architecte:{lookup:async s=>{scope.tenantId='other';return {...s,receipt:'proof',outcome:'completed'};},verify:async()=>true}}});
  assert.equal((await manager.advance(scope)).action,'confirm');
  assert.equal(store.read(original).state,'completed');assert.equal(store.read(other).state,'running');assert.equal(store.history(other).length,2);
 }finally{store.close();}
});
