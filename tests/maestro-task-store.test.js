import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
test('claims are exclusive and decisions survive restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-tasks-')),filename=join(dir,'tasks.sqlite');
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 let a,b;
 try{
 a=openTaskStore({filename});b=openTaskStore({filename});
 assert.equal(a.register(s).state,'pending');
 assert.equal(a.claim(s,0),true);
 assert.equal(b.claim(s,0),false);
 assert.equal(b.read(s).state,'running');
 assert.equal(b.read({...s,tenantId:'other'}),null);
 assert.throws(()=>b.record(s,0,{action:'block'}),/STALE_RECORD/);
 a.close();a=null;b.close();b=null;
 a=openTaskStore({filename});
 assert.equal(a.record(s,1,{...s,action:'confirm',receipt:'proof'}).state,'completed');
 assert.equal(a.history(s).length,3);
 assert.equal(a.claim(s,2),false);
 }finally{a?.close();b?.close();rmSync(dir,{recursive:true,force:true});}
});
