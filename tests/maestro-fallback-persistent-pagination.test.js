import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackScheduledRuntime} from '../src/core/maestro-fallback-scheduled-runtime.js';
test('pagination reaches last authorized project despite reopening each cycle',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'fallback-pages-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const entries=Array.from({length:60},(_,i)=>({scope:{tenantId:'t',projectId:'p'+(i+1),runId:'r'}}));
 const checked=[],executed=[];
 const options={filename:join(dir,'db'),maxScopes:20,listScopes:()=>entries,authorize:scope=>{checked.push(scope.projectId);return scope.projectId==='p60';},execute:({scope})=>{executed.push(scope.projectId);return {status:'completed'};}};
 for(let now=1;now<=3;now++){const runtime=openFallbackScheduledRuntime(options);try{assert.equal((await runtime.cycle({now})).status,now===3?'productive':'cycle-exhausted');}finally{runtime.close();}}
 assert.deepEqual(checked,entries.map(e=>e.scope.projectId));assert.deepEqual(executed,['p60']);
});
