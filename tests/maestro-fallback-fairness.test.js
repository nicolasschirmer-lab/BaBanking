import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackScheduledRuntime} from '../src/core/maestro-fallback-scheduled-runtime.js';
test('least recently attempted projects rotate across process lifecycle',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'fallback-fairness-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const calls=[];const options={filename:join(dir,'db'),listScopes:()=>['a','b','c'].map(projectId=>({scope:{tenantId:'t',projectId,runId:'r'}})),authorize:()=>true,execute:({scope})=>{calls.push(scope.projectId);return {status:'completed'};}};
 for(let now=1;now<=6;now++){const runtime=openFallbackScheduledRuntime(options);try{assert.equal((await runtime.cycle({now})).status,'productive');}finally{runtime.close();}}
 assert.deepEqual(calls,['a','b','c','a','b','c']);
});
