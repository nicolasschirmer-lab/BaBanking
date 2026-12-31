import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackScheduledRuntime} from '../src/core/maestro-fallback-scheduled-runtime.js';
const scope={tenantId:'t',projectId:'p',runId:'r'};
test('two runtimes sharing SQLite cannot execute overlapping cycles',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'cycle-claim-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 let release,entered;const gate=new Promise(r=>release=r),started=new Promise(r=>entered=r);let calls=0;
 const options={filename:join(dir,'db'),listScopes:()=>[{scope}],authorize:()=>true,execute:async()=>{calls++;entered();await gate;return {status:'completed'};}};
 const a=openFallbackScheduledRuntime(options),b=openFallbackScheduledRuntime(options);let pending;
 try{pending=a.cycle({now:1});await started;assert.deepEqual(await b.cycle({now:1}),{status:'busy'});assert.equal(calls,1);release();assert.equal((await pending).status,'productive');assert.equal((await b.cycle({now:2})).status,'productive');assert.equal(calls,2);}finally{release();await pending;a.close();b.close();}
});
test('uncertain cycle failure retains claim across reopening',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'cycle-uncertain-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const options={filename:join(dir,'db'),listScopes:()=>[{scope}],authorize:()=>true,execute:()=>({status:'unknown'})};
 let a=openFallbackScheduledRuntime(options);try{await assert.rejects(a.cycle({now:1}),/INVALID_STATUS/);}finally{a.close();}
 a=openFallbackScheduledRuntime(options);try{assert.deepEqual(await a.cycle({now:2}),{status:'busy'});}finally{a.close();}
});
