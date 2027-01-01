import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync,backup} from 'node:sqlite';
import {mkdtempSync,rmSync,chmodSync,readFileSync,copyFileSync,constants,existsSync,appendFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openTaskStore} from '../src/core/maestro-task-store.js';

const digest=filename=>createHash('sha256').update(readFileSync(filename)).digest('hex');
const scope={tenantId:'tenant-a',projectId:'maestro',runId:'run-1',key:'pbi-1',agent:'architecte'};
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'maestro-restore-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return path=>join(dir,path);}
async function snapshot(source,target){
 const db=new DatabaseSync(source,{readOnly:true});
 try{await backup(db,target);}finally{db.close();}
 chmodSync(target,0o600);
 return digest(target);
}
// Test-only restoration into a new private file, never overwrite a target.
function restoreVerified(source,target,expected){
 if(digest(source)!==expected)throw Error('BACKUP_DIGEST_MISMATCH');
 copyFileSync(source,target,constants.COPYFILE_EXCL);chmodSync(target,0o600);
 assert.equal(digest(target),expected);
 const db=new DatabaseSync(target,{readOnly:true});
 try{assert.deepEqual(db.prepare('PRAGMA integrity_check').all().map(row=>row.integrity_check),['ok']);}finally{db.close();}
}
test('real SQLite online backup restores task, history, attempt and tenant isolation to a separate file',async t=>{
 const path=fixture(t),live=path('live.sqlite'),saved=path('backup.sqlite'),restored=path('restored.sqlite');
 const other={...scope,tenantId:'tenant-b'};
 const source=openTaskStore({filename:live});
 try{
  source.register(scope);source.bindCommit(scope,'a'.repeat(40));assert.equal(source.claim(scope,0),true);source.register(other);
  const expected={task:source.read(scope),history:source.history(scope),attempts:source.listAttempts(scope),commit:source.expectedCommit(scope),other:source.read(other)};
  const hash=await snapshot(live,saved);
  source.record(scope,1,{...scope,action:'confirm',receipt:'live-after-backup'});
  restoreVerified(saved,restored,hash);
  const copy=openTaskStore({filename:restored});
  try{
   assert.deepEqual(copy.read(scope),expected.task);
   assert.deepEqual(copy.history(scope),expected.history);
   assert.deepEqual(copy.listAttempts(scope),expected.attempts);
   assert.equal(copy.expectedCommit(scope),expected.commit);
   assert.deepEqual(copy.read(other),expected.other);
   assert.equal(copy.read({...scope,tenantId:'absent'}),null);
   assert.deepEqual(copy.listTaskScopes({tenantId:'tenant-a',projectId:'maestro'}),[scope]);
   assert.equal(copy.claim(scope,0),false);
   copy.record(scope,1,{...scope,action:'confirm',receipt:'restored-copy-only'});
   assert.equal(source.read(scope).receipt,'live-after-backup');
   assert.equal(copy.read(scope).receipt,'restored-copy-only');
  }finally{copy.close();}
  assert.equal(digest(saved),hash);
 }finally{source.close();}
});
test('tampered backup and existing destination are rejected without overwriting existing files',async t=>{
 const path=fixture(t),live=path('live.sqlite'),saved=path('backup.sqlite'),target=path('restore.sqlite');
 const src=openTaskStore({filename:live});try{src.register(scope);}finally{src.close();}
 const hash=await snapshot(live,saved);
 restoreVerified(saved,target,hash);const original=digest(target);
 assert.throws(()=>restoreVerified(saved,target,hash),/EEXIST/);assert.equal(digest(target),original);
 appendFileSync(saved,'tampered');
 const newTarget=path('untrusted.sqlite');
 assert.throws(()=>restoreVerified(saved,newTarget,hash),/BACKUP_DIGEST_MISMATCH/);assert.equal(existsSync(newTarget),false);
 assert.equal(digest(target),original);
});
