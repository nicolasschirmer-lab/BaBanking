import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackScheduledRuntime} from '../src/core/maestro-fallback-scheduled-runtime.js';
const entry=projectId=>({scope:{tenantId:'t',projectId,runId:'r'}});
test('scheduler persists retry delay and suspension across restart and switches projects',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'scheduled-fallback-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const filename=join(dir,'db'),calls=[];let available=false;
 const options={filename,listScopes:()=>[entry('a'),entry('b'),entry('c')],authorize:()=>true,execute:({scope})=>{calls.push(scope.projectId);return {status:scope.projectId==='a'?(available?'completed':'execution-unavailable'):scope.projectId==='b'?'budget-exhausted':'completed'};}};
 // Unavailable is reported as an exception by the execution adapter.
 const execute=options.execute;options.execute=args=>{const r=execute(args);if(r.status==='execution-unavailable')throw Error('offline');return r;};
 let runtime=openFallbackScheduledRuntime(options);try{assert.equal((await runtime.cycle({now:1})).status,'productive');assert.deepEqual(calls,['a','b','c']);}finally{runtime.close();}
 runtime=openFallbackScheduledRuntime(options);try{calls.length=0;assert.equal((await runtime.cycle({now:2})).status,'productive');assert.deepEqual(calls,['c']);calls.length=0;available=true;assert.equal((await runtime.cycle({now:60001})).status,'productive');assert.deepEqual(calls,['a']);}finally{runtime.close();}
});

test('invalid cycle input must not leave a durable lock or block a valid retry',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'invalid-cycle-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const filename=join(dir,'db'),calls=[];
 const opts={filename,listScopes:()=>[entry('a')],authorize:()=>true,execute:({scope})=>{calls.push(scope.projectId);return {status:'completed'};}};
 let runtime=openFallbackScheduledRuntime(opts);
 try{for(const args of [undefined,null,{}, {now:-1},{now:NaN},{now:1.5}])await assert.rejects(runtime.cycle(args),/INVALID_TIME/);}finally{runtime.close();}
 runtime=openFallbackScheduledRuntime(opts);
 try{assert.deepEqual(await runtime.cycle({now:1}),{status:'productive',checked:1});assert.deepEqual(calls,['a']);}finally{runtime.close();}
});
