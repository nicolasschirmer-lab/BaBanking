import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,chmodSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
test('store rejects unsafe paths and permissions',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-guard-'));
 try{
  assert.throws(()=>openTaskStore({filename:'relative.sqlite'}),/INVALID_PATH/);
  const shared=join(dir,'shared');mkdirSync(shared);chmodSync(shared,0o777);
  assert.throws(()=>openTaskStore({filename:join(shared,'db')}),/PRIVATE_DIRECTORY_REQUIRED/);
  const file=join(dir,'public.sqlite');writeFileSync(file,'');chmodSync(file,0o644);
  assert.throws(()=>openTaskStore({filename:file}),/PRIVATE_FILE_REQUIRED/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('store rejects invalid decisions without altering durable state',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-guard-'));let store;
 try{
  store=openTaskStore({filename:join(dir,'db')});
  assert.throws(()=>store.register({...s,agent:'unknown'}),/INVALID_AGENT/);
  assert.throws(()=>store.read({...s,key:''}),/INVALID_SCOPE/);
  store.register(s);assert.equal(store.claim(s,99),false);assert.equal(store.claim(s,0),true);
  assert.throws(()=>store.record(s,0,{action:'block'}),/STALE_RECORD/);
  assert.throws(()=>store.record(s,1,{action:'unknown'}),/INVALID_DECISION/);
  assert.throws(()=>store.record(s,1,{action:'confirm',receipt:'x',key:'other'}),/INVALID_RECEIPT/);
  assert.equal(store.read(s).version,1);assert.equal(store.history(s).length,2);
  assert.equal(store.record(s,1,{action:'block'}).state,'reconcile');
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
