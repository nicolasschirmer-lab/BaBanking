import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
test('task inventory isolates tenants and projects and survives restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-inventory-')),filename=join(dir,'tasks.db');
 let store=openTaskStore({filename});
 const scope={tenantId:'t',projectId:'p'},base={...scope,runId:'r',agent:'architecte'};
 try{
 const a={...base,key:'a'},b={...base,key:'b',agent:'sentinelle'};
 for(const task of [b,a,{...a,tenantId:'other'},{...a,projectId:'other'}])store.register(task);
 store.close();store=openTaskStore({filename});
 assert.deepEqual(store.listTaskScopes(scope),[a,b]);
 assert.deepEqual(store.listTaskScopes({...scope,projectId:'missing'}),[]);
 assert.throws(()=>store.listTaskScopes({...scope,tenantId:''}),/INVALID_SCOPE/);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
test('task inventory rejects oversized result instead of silently truncating',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-inventory-limit-')),store=openTaskStore({filename:join(dir,'tasks.db')});
 const scope={tenantId:'t',projectId:'p'};
 try{
 for(let i=0;i<1000;i++)store.register({...scope,runId:'r',key:String(i),agent:'eclaireur'});
 assert.equal(store.listTaskScopes(scope).length,1000);
 store.register({...scope,runId:'r',key:'overflow',agent:'eclaireur'});
 assert.throws(()=>store.listTaskScopes(scope),/TASK_SCOPE_LIMIT/);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
