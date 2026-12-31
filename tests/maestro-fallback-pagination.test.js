import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFallbackScheduler} from '../src/core/maestro-fallback-scheduler.js';
test('bounded scan rotates past inaccessible projects',async()=>{
 const entries=Array.from({length:60},(_,i)=>({scope:{tenantId:'t',projectId:'p'+(i+1),runId:'r'}}));
 const checked=[],executed=[];
 const cycle=createFallbackScheduler({maxScopes:20,listScopes:()=>entries,authorize:scope=>{checked.push(scope.projectId);return scope.projectId==='p60';},execute:({scope})=>{executed.push(scope.projectId);return {status:'completed'};},journal:()=>{}});
 assert.deepEqual(await cycle({now:1}),{status:'cycle-exhausted',checked:20});
 assert.deepEqual(await cycle({now:2}),{status:'cycle-exhausted',checked:20});
 assert.deepEqual(await cycle({now:3}),{status:'productive',checked:20});
 assert.deepEqual(checked,entries.map(e=>e.scope.projectId));assert.deepEqual(executed,['p60']);
});
