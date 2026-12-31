import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackScheduledRuntime} from '../src/core/maestro-fallback-scheduled-runtime.js';
test('stable anchor survives deleted project, new project and reordered registry',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'anchor-mutation-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 let ids=['c','a','b'];const calls=[];
 const options={filename:join(dir,'db'),listScopes:()=>ids.map(projectId=>({scope:{tenantId:'t',projectId,runId:'r'}})),authorize:()=>true,execute:({scope})=>{calls.push(scope.projectId);return {status:'completed'};}};
 async function cycle(now){const r=openFallbackScheduledRuntime(options);try{assert.equal((await r.cycle({now})).status,'productive');}finally{r.close();}}
 await cycle(1);ids=['d','c','b'];await cycle(2);ids=['d','a','c'];await cycle(3);await cycle(4);await cycle(5);assert.deepEqual(calls,['a','b','c','d','a']);
});
