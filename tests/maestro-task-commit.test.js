import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
test('expected commit is immutable and survives restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-commit-')),filename=join(dir,'tasks.sqlite');
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'},sha='a'.repeat(40);
 let store;
 try{store=openTaskStore({filename});store.register(s);assert.equal(store.bindCommit(s,sha),sha);store.close();store=null;
 store=openTaskStore({filename});assert.equal(store.expectedCommit(s),sha);assert.throws(()=>store.bindCommit(s,'b'.repeat(40)),/COMMIT_CONFLICT/);assert.equal(store.expectedCommit({...s,tenantId:'other'}),null);
 const late={...s,key:'late'};store.register(late);store.claim(late,0);assert.throws(()=>store.bindCommit(late,sha),/TASK_ALREADY_STARTED/);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
