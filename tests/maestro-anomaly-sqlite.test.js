import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,chmodSync,writeFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {openSqliteAnomalyStore} from '../src/core/maestro-anomaly-sqlite.js';
import {fixture,project,scope,input} from './fixtures/anomaly-recovery.mjs';
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'mae029-')),filename=join(dir,'private.sqlite3'),handles=[];
 const open=()=>{const s=openSqliteAnomalyStore({filename});handles.push(s);return s;};
 const store=open();store.register({...scope,project:project()});
 t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
 return {dir,filename,store,open};
}
function crash(filename,phase,receipt=true){
 const p=spawnSync(process.execPath,[fileURLToPath(new URL('./fixtures/anomaly-recovery.mjs',import.meta.url)),'--crash',filename,phase,receipt?'receipt':'none'],{encoding:'utf8',timeout:15000});
 assert.equal(p.status,91,p.stderr);
}
test('SQLite persists a full circuit, journal and distinct receipts across reopen',async t=>{
 const f=setup(t),c=fixture(f.store);await c.circuit.start(input);
 const end=await c.circuit.run(scope);assert.equal(end.state,'closed');
 assert.equal(f.store.verify().receipts,3);f.store.close();
 const recovered=f.open(),r=recovered.read(scope);
 assert.equal(r.runs[0].state,'closed');assert.equal(r.project.backlog[0].status,'En cours');assert.equal(recovered.verify().snapshots,8);
});
test('CAS prevents overwriting with a stale connection; scopes stay distinct',t=>{
 const f=setup(t),other=f.open(),r=f.store.read(scope);
 f.store.register({...scope,tenantId:'other',project:project()});
 f.store.compareAndSwap({...scope,expectedVersion:r.version,project:r.project,runs:r.runs});
 assert.throws(()=>other.compareAndSwap({...scope,expectedVersion:r.version,project:r.project,runs:r.runs}),/STALE_RECORD/);
 assert.equal(other.read({...scope,tenantId:'other'}).version,0);
 assert.throws(()=>other.read({...scope,tenantId:'missing'}),/UNKNOWN_SCOPE/);
 assert.throws(()=>other.register({...scope,project:project()}),/DUPLICATE_PROJECT/);
});
for(const phase of ['repair','replay','qualification']){
 test('process exit after '+phase+' receipt: resume without duplicate dispatch',async t=>{
  const f=setup(t);await fixture(f.store).circuit.start(input);f.store.close();
  crash(f.filename,phase);
  const reopened=f.open(),state=reopened.read(scope).runs[0];assert.equal(state.state,'inflight');assert.equal(state.task.phase,phase);
  const c=fixture(reopened);const end=await c.circuit.resume(scope);
  assert.equal(end.state,'closed');assert.equal(end.history.filter(x=>x.event==='RECOVERED_RECEIPT').length,1);assert.ok(!c.calls.includes(phase));
  assert.equal(reopened.verify().receipts,3);assert.equal(reopened.read(scope).project.anomalies[0].status,'Clôturée');
 });
}
test('process exit before receipt: stays reserved and never redispatches',async t=>{
 const f=setup(t);await fixture(f.store).circuit.start(input);f.store.close();crash(f.filename,'repair',false);
 const reopened=f.open(),c=fixture(reopened),before=reopened.read(scope);
 assert.equal((await c.circuit.resume(scope)).state,'inflight');assert.equal((await c.circuit.step(scope)).state,'inflight');
 assert.deepEqual(c.calls,[]);assert.deepEqual(reopened.read(scope),before);assert.equal(reopened.verify().receipts,0);
});
test('duplicate receipt is idempotent and conflicting receipt is refused',async t=>{
 const f=setup(t);const c=fixture(f.store,{repair:(task,result)=>{
  const args={...scope,taskKey:task.taskKey,result};
  assert.deepEqual(f.store.recordReceipt(args),f.store.recordReceipt(args));
  assert.throws(()=>f.store.recordReceipt({...args,result:{...result,correction:'Different'}}),/RECEIPT_CONFLICT/);return result;
 }});
 await c.circuit.start(input);assert.equal((await c.circuit.run(scope)).state,'closed');assert.equal(f.store.verify().receipts,3);
});
test('recovery requires renewed permissions for the coordinator and task author',async t=>{
 for(const actor of ['m','a']){
  const f=setup(t);await fixture(f.store).circuit.start(input);f.store.close();crash(f.filename,'repair');
  const reopened=f.open(),c=fixture(reopened,{revoked:new Set([actor])});
  assert.equal((await c.circuit.resume(scope)).state,'blocked');assert.deepEqual(c.calls,[]);
  assert.equal(reopened.read(scope).project.anomalies[0].status,'Ouverte');
 }
});
test('receipts for other scopes or unknown tasks cannot be stored',async t=>{
 const f=setup(t);const c=fixture(f.store,{repair:(task,result)=>{
  assert.throws(()=>f.store.recordReceipt({...scope,tenantId:'other',taskKey:task.taskKey,result}),/UNKNOWN_SCOPE/);
  assert.throws(()=>f.store.recordReceipt({...scope,taskKey:'fake',result}),/INVALID_TASK_RESULT/);return result;
 }});await c.circuit.start(input);assert.equal((await c.circuit.run(scope)).state,'closed');
});
test('adapter throws after receipt: recovery consumes saved result only',async t=>{
 const f=setup(t),c=fixture(f.store,{repair:(task,result)=>{f.store.recordReceipt({...scope,taskKey:task.taskKey,result});throw Error('transport');}});
 await c.circuit.start(input);assert.equal((await c.circuit.run(scope)).state,'inflight');assert.equal((await c.circuit.resume(scope)).state,'closed');assert.equal(c.calls.filter(x=>x==='repair').length,1);
});
test('stale claim after a competing write remains reserved, no automatic reapplication',async t=>{
 const f=setup(t);await fixture(f.store).circuit.start(input);f.store.close();crash(f.filename,'repair');
 const reopened=f.open(),r=reopened.read(scope),c=fixture(reopened);
 reopened.compareAndSwap({...scope,expectedVersion:r.version,project:r.project,runs:r.runs});
 await assert.rejects(c.circuit.resume(scope),/CLAIM_NOT_CURRENT/);
 assert.equal(reopened.read(scope).runs[0].state,'inflight');assert.deepEqual(c.calls,[]);
});
test('invalid saved proof never closes anomaly',async t=>{
 const f=setup(t),c=fixture(f.store,{qualification:(task,result)=>({...result,testReportHash:'f'.repeat(64)})});
 await c.circuit.start(input);assert.equal((await c.circuit.run(scope)).state,'blocked');assert.equal(f.store.read(scope).project.anomalies[0].status,'À rejouer');
});
test('private path and unrelated database protected',t=>{
 const f=setup(t),unknown=join(f.dir,'unknown.sqlite3'),db=new DatabaseSync(unknown);db.exec('CREATE TABLE other(x)');db.close();chmodSync(unknown,0o600);
 assert.throws(()=>openSqliteAnomalyStore({filename:unknown}),/UNKNOWN_DATABASE/);
 const unsafe=join(f.dir,'unsafe.sqlite3');writeFileSync(unsafe,'bad',{mode:0o644});assert.throws(()=>openSqliteAnomalyStore({filename:unsafe}),/PRIVATE_FILE/);
 const link=join(f.dir,'link.sqlite3');symlinkSync(f.filename,link);assert.throws(()=>openSqliteAnomalyStore({filename:link}),/PRIVATE_FILE/);
});
test('modified snapshot or receipt is detected by integrity verification',async t=>{
 const f=setup(t);await fixture(f.store).circuit.start(input);await fixture(f.store).circuit.run(scope);f.store.close();
 const raw=new DatabaseSync(f.filename);raw.exec("UPDATE receipts SET payload='{}'");raw.close();
 const reopened=f.open();assert.throws(()=>reopened.verify(),/RECEIPT_INTEGRITY/);
 const tamper=new DatabaseSync(f.filename);tamper.exec("UPDATE snapshots SET payload='{}' WHERE version=7");tamper.close();
 assert.throws(()=>reopened.read(scope),/SNAPSHOT_INTEGRITY/);
});

test('recovery status uses durable receipt without dispatch or mutation',async t=>{
 const f=setup(t);await fixture(f.store).circuit.start(input);f.store.close();crash(f.filename,'repair');
 const store=f.open(),c=fixture(store),before=store.read(scope);
 assert.equal(await c.circuit.recoveryStatus(scope),'RECONCILE_WITH_AUTHORIZATION');
 assert.deepEqual(store.read(scope),before);assert.deepEqual(c.calls,[]);
 const denied=fixture(store,{revoked:new Set(['m'])});
 await assert.rejects(denied.circuit.recoveryStatus(scope),/PERMISSION_/);
 store.compareAndSwap({...scope,expectedVersion:before.version,project:before.project,runs:before.runs});
 assert.equal(await c.circuit.recoveryStatus(scope),'MANUAL_STALE_CLAIM');
});
test('recovery status without receipt requires manual investigation',async t=>{
 const f=setup(t);await fixture(f.store).circuit.start(input);f.store.close();crash(f.filename,'repair',false);
 const store=f.open(),c=fixture(store),before=store.read(scope);
 assert.equal(await c.circuit.recoveryStatus(scope),'MANUAL_UNKNOWN_OUTCOME');
 assert.deepEqual(store.read(scope),before);assert.deepEqual(c.calls,[]);
});

test('competing write during receipt lookup invalidates recovery diagnostic',async t=>{
 const f=setup(t);await fixture(f.store).circuit.start(input);f.store.close();crash(f.filename,'repair');
 const store=f.open(),before=store.read(scope);
 let reads=0;
 const wrapped={...store,readReceipt:async args=>{
  const receipt=store.readReceipt(args);
  reads++;
  store.compareAndSwap({...scope,expectedVersion:before.version,project:before.project,runs:before.runs});
  return receipt;
 }};
 const c=fixture(wrapped);
 assert.equal(await c.circuit.recoveryStatus(scope),'MANUAL_STALE_CLAIM');
 assert.equal(reads,1);assert.deepEqual(c.calls,[]);
 assert.equal(store.read(scope).version,before.version+1);
});

test('two coordinators sharing SQLite cannot dispatch the same repair twice',async t=>{
 const f=setup(t),a=fixture(f.store),b=fixture(f.store);
 await a.circuit.start(input);
 const results=await Promise.allSettled([a.circuit.step(scope),b.circuit.step(scope)]);
 assert.ok(results.every(x=>x.status==='fulfilled'));
 assert.equal([...a.calls,...b.calls].filter(x=>x==='repair').length,1);
 assert.equal(f.store.read(scope).runs[0].state,'replay');
 assert.equal(f.store.verify().receipts,1);
});

test('simultaneous reconciliation consumes a persisted repair receipt once',async t=>{
 const f=setup(t);await fixture(f.store).circuit.start(input);f.store.close();crash(f.filename,'repair');
 const store=f.open(),a=fixture(store),b=fixture(store),before=store.read(scope);
 const results=await Promise.all([a.circuit.reconcile(scope),b.circuit.reconcile(scope)]);
 assert.ok(results.every(x=>x.state==='replay'));
 const after=store.read(scope);
 assert.equal(after.version,before.version+1);
 assert.equal(after.runs[0].history.filter(x=>x.event==='RECOVERED_RECEIPT').length,1);
 assert.deepEqual([...a.calls,...b.calls],[]);
 assert.equal(store.verify().receipts,1);
});
