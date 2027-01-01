import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openSchedulerStore} from '../src/core/maestro-scheduler-store.js';
test('scheduler history survives restart, retains per scope and sanitizes failures',()=>{
 const dir=mkdtempSync(join(tmpdir(),'scheduler-store-')),filename=join(dir,'db');
 const scope={tenantId:'t',projectId:'p'},other={tenantId:'other',projectId:'p'},at='2026-12-31T10:00:00Z';
 let allowed=true;
 const open=()=>openSchedulerStore({filename,maxHistory:2,authorize:()=>allowed});
 let s=open();
 try{
 s.record(scope,{at,state:'completed',processed:1});
 s.record(other,{at,state:'completed',processed:9});
 s.record(scope,{at,state:'failed',reason:'secret'});
 s.record(scope,{at,state:'blocked'});
 assert.deepEqual(s.list(scope).map(x=>x.state),['blocked','failed']);
 assert.equal(s.list(scope)[1].reason,'SCHEDULER_TICK_FAILED');
 assert.equal(s.list(other)[0].processed,9);
 assert.equal(s.list(scope,{limit:1}).length,1);
 assert.throws(()=>s.record(scope,{at,state:'completed',processed:-1}),/INVALID_EVENT/);
 assert.throws(()=>s.record(scope,{at:'bad',state:'failed'}),/INVALID_EVENT/);
 assert.throws(()=>s.list(scope,{limit:0}),/INVALID_LIMIT/);
 allowed=false;assert.throws(()=>s.list(scope),/FORBIDDEN/);assert.throws(()=>s.record(scope,{at,state:'failed'}),/FORBIDDEN/);allowed=true;
 s.close();s=open();
 assert.equal(s.list(scope).length,2);assert.equal(s.list(other).length,1);
 assert.equal(s.list({...scope,projectId:'other'}).length,0);
 }finally{s.close();rmSync(dir,{recursive:true,force:true});}
});
