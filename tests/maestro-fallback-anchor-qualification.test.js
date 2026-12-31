import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createFallbackScheduler} from '../src/core/maestro-fallback-scheduler.js';
import {openFallbackScheduledRuntime} from '../src/core/maestro-fallback-scheduled-runtime.js';
import {openFallbackRetryStore} from '../src/core/maestro-fallback-retry-store.js';
const entry=projectId=>({scope:{tenantId:'t',projectId,runId:'r'}});
const fixture=t=>{const dir=mkdtempSync(join(tmpdir(),'fallback-anchor-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'db');};
test('persisted anchor rotates three productive scopes across runtime restarts',async t=>{
 const filename=fixture(t),calls=[];
 const opts={filename,maxScopes:1,listScopes:()=>['a','b','c'].map(entry),authorize:()=>true,execute:({scope})=>{calls.push(scope.projectId);return {status:'completed'};}};
 for(let now=1;now<=4;now++){const runtime=openFallbackScheduledRuntime(opts);try{assert.deepEqual(await runtime.cycle({now}),{status:'productive',checked:1});}finally{runtime.close();}}
 assert.deepEqual(calls,['a','b','c','a']);
});
test('failed anchor read or write prevents dispatch; next valid cycle resumes',async()=>{
 for(const fault of ['read','write']){
  let failing=true,calls=0,anchor=null;
  const cycle=createFallbackScheduler({listScopes:()=>[entry('a')],authorize:()=>true,execute:()=>{calls++;return {status:'completed'};},journal:()=>{},readAnchor:()=>{if(failing&&fault==='read')throw Error('READ_FAILED');return anchor;},writeAnchor:scope=>{if(failing&&fault==='write')throw Error('WRITE_FAILED');anchor=JSON.stringify([scope.tenantId,scope.projectId,scope.runId]);}});
  await assert.rejects(cycle({now:1}),/FAILED/);assert.equal(calls,0);
  failing=false;assert.equal((await cycle({now:2})).status,'productive');assert.equal(calls,1);
 }
});
test('invalid result after dispatch leaves durable claim; reopening cannot replay without recovery',async t=>{
 const filename=fixture(t),calls=[];
 // Invalid status after dispatch forces a failure before release; this exercises
 // the same retained-claim path as a failed post-dispatch journal operation.
 const opts={filename,listScopes:()=>[entry('a')],authorize:()=>true,execute:({scope})=>{calls.push(scope.projectId);return {status:'unexpected'};}};
 let runtime=openFallbackScheduledRuntime(opts);
 try{await assert.rejects(runtime.cycle({now:1}),/INVALID_STATUS/);}finally{runtime.close();}
 const store=openFallbackRetryStore(filename);try{assert.ok(store.inspectCycle()?.owner);assert.ok(store.readAnchor());}finally{store.close();}
 runtime=openFallbackScheduledRuntime(opts);
 try{assert.deepEqual(await runtime.cycle({now:2}),{status:'busy'});assert.deepEqual(calls,['a']);}finally{runtime.close();}
});
